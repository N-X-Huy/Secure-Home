const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { test } = require("node:test");

const Cart = require("../models/cart");
const Checkout = require("../models/checkout");
const Order = require("../models/order");
const Product = require("../models/product");
const User = require("../models/user");
const { initializeCheckout, startRecovery } = require("../services/checkoutService");

test("COD against an isolated local MongoDB database", async (t) => {
  const dbName = "secure_home_sprint2_" + randomUUID().replaceAll("-", "");
  process.env.JWT_SECRET = randomUUID();
  const app = express();
  app.use(express.json());
  app.use("/orders", require("../routes/orderRoutes"));
  app.use("/cart", require("../routes/cartRoutes"));
  app.use("/shipping", require("../routes/shippingRoutes"));
  let server;
  try {
    const port = Number(process.env.SPRINT2_MONGO_PORT || 27017);
    await mongoose.connect("mongodb://127.0.0.1:" + port, { dbName, serverSelectionTimeoutMS: 3000 });
    const mode = await initializeCheckout();
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = "http://127.0.0.1:" + server.address().port;
    const oid = () => new mongoose.Types.ObjectId();
    let productNumber = 0;

    async function account(role = "customer") {
      const user = await User.create({ name: "Fixture", email: randomUUID() + "@example.test", password: "fixture-only", role });
      const token = jwt.sign({ id: String(user._id), tokenVersion: 0 }, process.env.JWT_SECRET);
      return { id: user._id, token };
    }
    async function request(path, account, method = "GET", body) {
      const response = await fetch(base + path, {
        method,
        headers: {
          ...(account && { Authorization: "Bearer " + account.token }),
          ...(body && { "Content-Type": "application/json" }),
        },
        body: body && JSON.stringify(body),
      });
      return { status: response.status, ...(await response.json()) };
    }
    function product(stock = 1) {
      const number = ++productNumber;
      return Product.create({
        name: "Camera " + number, sku: "CAM" + number, price: 1000,
        description: "Fixture", category: oid(), brand: oid(), stock,
      });
    }
    const cart = (user, ...items) => Cart.create({ user: user.id, items: items.map((p) => ({ product: p._id, quantity: 1 })) });
    const quote = (user) => request("/orders/checkout/quote", user);
    const submit = (user, quoted, key = randomUUID()) => request("/orders/checkout", user, "POST", {
      key, quote: quoted.quote, name: "Fixture", phone: "0900000000", address: "Fixture address",
      total: 1, shippingFee: 1,
    });

    await t.test("admin fee, repeat submission, snapshot and ownership", async () => {
      const [admin, employee, buyer, other, item] = await Promise.all([
        account("admin"), account("employee"), account(), account(), product(3),
      ]);
      assert.equal((await request("/shipping/cod", employee, "PUT", { fee: 250 })).status, 403);
      assert.equal((await request("/shipping/cod", admin, "PUT", { fee: 250 })).status, 200);
      await cart(buyer, item);
      const quoted = await quote(buyer);
      assert.equal(quoted.total, 1250);
      const key = randomUUID();
      const attempts = await Promise.all([submit(buyer, quoted, key), submit(buyer, quoted, key)]);
      const result = await request("/orders/checkout/status/" + key, buyer);
      assert.equal(result.state, "completed");
      for (const attempt of attempts) {
        assert.ok(attempt.state === "completed" || attempt.state === "pending");
        if (attempt.order) assert.equal(attempt.order._id, result.order._id);
      }
      assert.equal(result.order.total, 1250);
      assert.equal(result.order.shippingFee, 250);
      assert.equal(result.order.items[0].unitPrice, 1000);
      assert.equal(await Order.countDocuments({ user: buyer.id }), 1);
      assert.equal((await Product.findById(item._id)).stock, 2);
      assert.equal((await Cart.findOne({ user: buyer.id })).items.length, 0);
      await request("/shipping/cod", admin, "PUT", { fee: 300 });
      assert.equal((await request("/orders/my/" + result.order._id, buyer)).order.shippingFee, 250);
      assert.equal((await request("/orders/my/" + result.order._id, other)).status, 404);
      assert.equal((await request("/orders/my/" + result.order._id, employee)).status, 403);
      assert.equal((await request("/orders/checkout/status/" + key, other)).status, 404);
    });

    await t.test("price/fee changes require reconfirmation and empty stock rejects quote", async () => {
      const [buyer, admin, item] = await Promise.all([account(), account("admin"), product()]);
      await cart(buyer, item);
      const prior = await quote(buyer);
      await Product.updateOne({ _id: item._id }, { $set: { price: 1200 } });
      assert.equal((await submit(buyer, prior)).status, 409);
      const newPrice = await quote(buyer);
      await request("/shipping/cod", admin, "PUT", { fee: 400 });
      assert.equal((await submit(buyer, newPrice)).status, 409);
      await Product.updateOne({ _id: item._id }, { $set: { stock: 0 } });
      assert.equal((await quote(buyer)).status, 409);
      assert.equal(await Order.countDocuments({ user: buyer.id }), 0);
    });

    await t.test("two customers compete for the final unit", async () => {
      const [a, b, item] = await Promise.all([account(), account(), product()]);
      await Promise.all([cart(a, item), cart(b, item)]);
      const [qa, qb] = await Promise.all([quote(a), quote(b)]);
      const results = await Promise.all([submit(a, qa), submit(b, qb)]);
      assert.equal(results.filter((result) => result.state === "completed").length, 1);
      assert.equal(await Order.countDocuments({ user: { $in: [a.id, b.id] } }), 1);
      const persisted = await Product.findById(item._id);
      assert.equal(persisted.stock, 0);
      assert.equal(persisted.soldCount, 1);
    });

    await t.test("interrupted order creation recovers and keeps cart changes", async () => {
      const [buyer, item, extra] = await Promise.all([account(), product(2), product()]);
      const originalCart = await cart(buyer, item);
      const quoted = await quote(buyer);
      const key = randomUUID();
      const createOrder = Order.create;
      Order.create = async () => { throw new Error("Injected interruption"); };
      try {
        assert.equal((await submit(buyer, quoted, key)).status, 202);
      } finally {
        Order.create = createOrder;
      }
      assert.equal(await Order.countDocuments({ user: buyer.id }), 0);
      assert.equal((await Product.findById(item._id)).stock, mode === "transaction" ? 2 : 1);
      const updatedCart = await Cart.findById(originalCart._id);
      if (mode === "durable") {
        updatedCart.items.push({ product: extra._id, quantity: 1 });
        await updatedCart.save();
      }
      const recovery = startRecovery(30);
      let result;
      try {
        for (let attempt = 0; attempt < 60; attempt++) {
          result = await request("/orders/checkout/status/" + key, buyer);
          if (await Checkout.exists({ user: buyer.id, key, state: "completed" })) break;
          await new Promise((resolve) => setTimeout(resolve, 30));
        }
      } finally {
        clearInterval(recovery);
      }
      assert.equal(result.state, "completed");
      assert.equal(await Order.countDocuments({ user: buyer.id }), 1);
      assert.equal((await Product.findById(item._id)).stock, 1);
      const remaining = await Cart.findById(originalCart._id);
      assert.deepEqual(remaining.items.map((line) => String(line.product)), mode === "durable" ? [String(extra._id)] : []);
    });

    await t.test("partial reservation restores only the previously held quantity", async () => {
      const [buyer, first, second] = await Promise.all([account(), product(), product()]);
      await cart(buyer, first, second);
      const quoted = await quote(buyer);
      const updateProduct = Product.updateOne;
      Product.updateOne = function (filter, update, ...args) {
        if (String(filter._id) === String(second._id) && update.$inc?.stock === -1) {
          return Promise.resolve({ modifiedCount: 0 });
        }
        return updateProduct.call(this, filter, update, ...args);
      };
      const key = randomUUID();
      try {
        assert.equal((await submit(buyer, quoted, key)).state, "failed");
      } finally {
        Product.updateOne = updateProduct;
      }
      assert.equal((await submit(buyer, quoted, key)).state, "failed");
      assert.equal(await Order.countDocuments({ user: buyer.id }), 0);
      for (const item of [first, second]) assert.equal((await Product.findById(item._id)).stock, 1);
      assert.equal((await Cart.findOne({ user: buyer.id })).items.length, 2);
    });

    await t.test("cart settlement interruption is safe on the selected topology", async () => {
      const [buyer, item] = await Promise.all([account(), product(4)]);
      const original = await cart(buyer, item);
      const quoted = await quote(buyer);
      const key = randomUUID();
      const updateCart = Cart.updateOne;
      Cart.updateOne = function (filter, update, ...args) {
        if (update.$pull?.items) throw new Error("Injected cart settlement interruption");
        return updateCart.call(this, filter, update, ...args);
      };
      let interrupted;
      try {
        interrupted = await submit(buyer, quoted, key);
      } finally {
        Cart.updateOne = updateCart;
      }
      if (mode === "transaction") {
        assert.equal(interrupted.status, 202);
        assert.equal(await Order.countDocuments({ user: buyer.id }), 0);
        assert.equal((await Product.findById(item._id)).stock, 4);
        assert.equal((await submit(buyer, quoted, key)).state, "completed");
        assert.equal((await Cart.findById(original._id)).items.length, 0);
        assert.equal((await Product.findById(item._id)).stock, 3);
        return;
      }
      assert.ok(interrupted.order);
      const edited = await request("/cart/items/" + original.items[0]._id, buyer, "PATCH", { quantity: 2 });
      assert.equal(edited.status, 200);
      assert.notEqual(edited.cart.items[0]._id, String(original.items[0]._id));
      assert.equal((await submit(buyer, quoted, key)).order._id, interrupted.order._id);
      const remaining = await Cart.findById(original._id);
      assert.equal(remaining.items.length, 1);
      assert.equal(remaining.items[0].quantity, 2);
      assert.equal((await Product.findById(item._id)).stock, 3);
    });

    await t.test("different request keys cannot both purchase the same cart version", async () => {
      const [buyer, item] = await Promise.all([account(), product(4)]);
      await cart(buyer, item);
      const quoted = await quote(buyer);
      await Promise.all([submit(buyer, quoted), submit(buyer, quoted)]);
      assert.equal(await Order.countDocuments({ user: buyer.id }), 1);
      assert.equal((await Product.findById(item._id)).stock, 3);
    });
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  }
});
