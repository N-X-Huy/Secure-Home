const { createHash } = require("node:crypto");
const mongoose = require("mongoose");
const Cart = require("../models/cart");
const Checkout = require("../models/checkout");
const Order = require("../models/order");
const Product = require("../models/product");
const ShippingSetting = require("../models/shippingSetting");

let transactions = false;
const orderCode = (id) => `SH-${id.toUpperCase()}`;
const conflict = (message) => Object.assign(new Error(message), { statusCode: 409 });
const changed = "Giá, phí giao hàng hoặc giỏ hàng đã thay đổi. Vui lòng kiểm tra và xác nhận lại.";
const unavailable = "Một sản phẩm không còn khả dụng hoặc không đủ tồn kho.";

async function getQuote(user) {
  const [cart, setting] = await Promise.all([
    Cart.findOne({ user }).populate("items.product").lean(),
    ShippingSetting.findById("cod").lean(),
  ]);
  if (!cart?.items.length) throw conflict("Giỏ hàng đang trống.");
  const lines = cart.items.map(({ _id, product, quantity }) => {
    if (!product?.isActive || !Number.isSafeInteger(quantity) || quantity < 1 ||
        product.stock < quantity) throw conflict(unavailable);
    const unitPrice = product.salePrice && product.salePrice < product.price
      ? product.salePrice : product.price;
    return {
      itemId: _id,
      price: product.price,
      salePrice: product.salePrice ?? null,
      orderItem: {
        product: product._id, name: product.name, sku: product.sku, quantity, unitPrice,
        image: product.images?.find((image) => image.isPrimary)?.url || product.images?.[0]?.url || "",
        lineTotal: unitPrice * quantity,
      },
    };
  });
  // Legacy carts can have several lines for the same product.
  const quantities = new Map();
  for (const { orderItem } of lines) {
    const key = String(orderItem.product);
    quantities.set(key, (quantities.get(key) || 0) + orderItem.quantity);
  }
  for (const item of cart.items) {
    if (quantities.get(String(item.product._id)) > item.product.stock) throw conflict(unavailable);
  }
  const shippingFee = setting?.fee ?? 0;
  const items = lines.map((line) => line.orderItem);
  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
  const total = subtotal + shippingFee;
  if (!Number.isFinite(total) || total < 0) throw conflict(unavailable);
  const version = cart.__v ?? 0;
  const quote = createHash("sha256").update(JSON.stringify([
    String(cart._id), version, shippingFee,
    lines.map(({ itemId, orderItem, price, salePrice }) => [
      String(itemId), String(orderItem.product), orderItem.quantity, price, salePrice,
    ]),
  ])).digest("hex");
  return { cart: cart._id, version, quote, lines, items, subtotal, shippingFee, total };
}

function groups(record) {
  const products = new Map();
  for (const { orderItem, price, salePrice } of record.lines) {
    const id = String(orderItem.product);
    const quantity = (products.get(id)?.quantity || 0) + orderItem.quantity;
    products.set(id, { id, quantity, price, salePrice });
  }
  return products.values();
}

const productFilter = ({ id, quantity, price, salePrice }) => ({
  _id: id, isActive: true, price, salePrice, stock: { $gte: quantity },
});

function cartVersion(record) {
  return record.version === 0
    ? { $or: [{ __v: 0 }, { __v: { $exists: false } }] }
    : { __v: record.version };
}

const transition = (record, from, state, reason) => Checkout.updateOne(
  { _id: record._id, state: from }, { $set: { state, ...(reason && { reason }) } },
);

async function settleCart(record, committed, options = {}) {
  await Cart.updateOne(
    { _id: record.cart, checkoutLock: record._id },
    {
      $unset: { checkoutLock: 1 },
      $inc: { __v: 1 },
      ...(committed && { $pull: { items: { _id: { $in: record.lines.map((line) => line.itemId) } } } }),
    },
    options,
  );
}

async function runTransaction(record) {
  try {
    await mongoose.connection.transaction(async (session) => {
      const options = { session };
      const claimed = await Checkout.updateOne(
        { _id: record._id, state: "pending" }, { $set: { state: "completed" } }, options,
      );
      if (!claimed.modifiedCount) return;
      const locked = await Cart.updateOne(
        { _id: record.cart, ...cartVersion(record), checkoutLock: null },
        { $set: { checkoutLock: record._id } }, options,
      );
      if (!locked.modifiedCount) throw conflict(changed);
      for (const group of groups(record)) {
        const held = await Product.updateOne(productFilter(group), {
          $inc: { stock: -group.quantity, soldCount: group.quantity },
        }, options);
        if (!held.modifiedCount) throw conflict(unavailable);
      }
      await Order.create([record.snapshot], options);
      await settleCart(record, true, options);
    });
  } catch (error) {
    if (error.statusCode !== 409) throw error;
    await transition(record, "pending", "failed", error.message);
  }
}

async function reserve(record) {
  const locked = await Cart.updateOne(
    { _id: record.cart, ...cartVersion(record), checkoutLock: null },
    { $set: { checkoutLock: record._id } },
  );
  if (!locked.modifiedCount && !await Cart.exists({ _id: record.cart, checkoutLock: record._id })) {
    await transition(record, "pending", "aborting", changed);
    return;
  }
  const marker = `checkoutMarks.${record._id}`;
  for (const group of groups(record)) {
    const held = await Product.updateOne(
      { ...productFilter(group), [marker]: { $exists: false } },
      { $set: { [marker]: "held" }, $inc: { stock: -group.quantity, activeCheckoutHolds: 1 } },
    );
    if (!held.modifiedCount && !await Product.exists({ _id: group.id, [marker]: "held" })) {
      await transition(record, "pending", "aborting", unavailable);
      return;
    }
  }
  await transition(record, "pending", "committing");
}

async function finishDurable(record) {
  if (record.state === "pending") {
    await reserve(record);
    record = await Checkout.findById(record._id).lean();
  }
  const committed = record.state === "committing";
  if (!committed && record.state !== "aborting") return;

  if (committed) {
    try {
      if (!await Order.exists({ orderCode: record.snapshot.orderCode })) {
        await Order.create(record.snapshot);
      }
    } catch (error) {
      if (error.code !== 11000 || !await Order.exists({ orderCode: record.snapshot.orderCode })) throw error;
    }
  }

  const marker = `checkoutMarks.${record._id}`;
  for (const { id, quantity } of groups(record)) {
    if (!committed) {
      // Fence an in-flight reservation even if it has not reached this product.
      await Product.updateOne(
        { _id: id, [marker]: { $exists: false } },
        { $set: { [marker]: "released" } },
      );
    }
    await Product.updateOne(
      { _id: id, [marker]: "held" },
      {
        $set: { [marker]: committed ? "sold" : "released" },
        $inc: { activeCheckoutHolds: -1, ...(committed ? { soldCount: quantity } : { stock: quantity }) },
      },
    );
  }
  await settleCart(record, committed);
  await transition(record, record.state, committed ? "completed" : "failed");
}

async function processCheckout(record) {
  if (record.state === "completed" || record.state === "failed") return;
  if (record.mode === "transaction") await runTransaction(record);
  else await finishDurable(record);
}

async function startCheckout(user, key, expectedQuote, customer) {
  const existing = await Checkout.findOne({ user, key }).lean();
  if (existing) return existing;
  let quote;
  try {
    quote = await getQuote(user);
    if (quote.quote !== expectedQuote) throw conflict(changed);
  } catch (error) {
    if (error.statusCode === 409) {
      const winner = await Checkout.findOne({ user, key }).lean();
      if (winner) return winner;
    }
    throw error;
  }
  const id = new mongoose.Types.ObjectId().toHexString();
  const snapshot = {
    orderCode: orderCode(id), user, items: quote.items, subtotal: quote.subtotal,
    shippingFee: quote.shippingFee, total: quote.total, customer, paymentMethod: "COD",
  };
  await new Order(snapshot).validate();
  try {
    const record = await Checkout.create({
      _id: id, user, key, cart: quote.cart, version: quote.version, quote: quote.quote,
      lines: quote.lines, snapshot, mode: transactions ? "transaction" : "durable",
    });
    return record.toObject();
  } catch (error) {
    if (error.code === 11000) {
      const winner = await Checkout.findOne({ user, key }).lean();
      if (winner) return winner;
    }
    throw error;
  }
}

async function checkoutStatus(user, key) {
  const record = await Checkout.findOne({ user, key }).lean();
  if (!record) return null;
  if (record.state === "failed") return { state: "failed", message: record.reason };
  const order = await Order.findOne({ user, orderCode: record.snapshot.orderCode }).lean();
  return order ? { state: "completed", order } : { state: "pending" };
}

async function initializeCheckout() {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  transactions = Boolean(hello.logicalSessionTimeoutMinutes && (hello.setName || hello.msg === "isdbgrid"));
  await Promise.all([Checkout.init(), Order.init(), ShippingSetting.init()]);
  return transactions ? "transaction" : "durable";
}

function startRecovery(interval = 5000) {
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const records = await Checkout.find({ state: { $in: ["pending", "committing", "aborting"] } })
        .sort({ updatedAt: 1 }).limit(25).lean();
      for (const record of records) {
        try {
          await processCheckout(record);
        } catch {
          await Checkout.updateOne({ _id: record._id, state: record.state }, { $set: { updatedAt: new Date() } });
        }
      }
    } catch {
      console.error("Checkout recovery temporarily unavailable.");
    } finally {
      running = false;
    }
  }, interval);
  timer.unref();
  return timer;
}

module.exports = { getQuote, startCheckout, processCheckout, checkoutStatus, initializeCheckout, startRecovery };
