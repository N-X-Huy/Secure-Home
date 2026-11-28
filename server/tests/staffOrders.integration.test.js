const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { test } = require("node:test");
const User = require("../models/user");
const Order = require("../models/order");
const Product = require("../models/product");
const Checkout = require("../models/checkout");

test("staff order lifecycle with isolated local MongoDB", async (t) => {
  const dbName = "secure_home_sprint3_" + randomUUID().replaceAll("-", "");
  process.env.JWT_SECRET = randomUUID();
  const app = express();
  app.use(express.json());
  app.use("/staff/orders", require("../routes/staffOrderRoutes"));
  app.use("/orders", require("../routes/orderRoutes"));
  let server;
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017", { dbName, serverSelectionTimeoutMS: 3000 });
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = "http://127.0.0.1:" + server.address().port;
    const oid = () => new mongoose.Types.ObjectId();
    const accounts = {};
    for (const role of ["customer", "employee", "admin"]) {
      const user = await User.create({ name: role, email: role + "@example.test", password: "fixture-only", role });
      accounts[role] = { id: user._id, token: jwt.sign({ id: String(user._id), tokenVersion: 0 }, process.env.JWT_SECRET) };
    }
    async function request(path, role, expected, body) {
      const response = await fetch(base + path, {
        method: body ? "PATCH" : "GET",
        headers: {
          ...(role && { Authorization: "Bearer " + accounts[role].token }),
          ...(body && { "Content-Type": "application/json" }),
        },
        body: body && JSON.stringify(body),
      });
      const data = await response.json();
      assert.equal(response.status, expected, JSON.stringify(data));
      return data;
    }
    const detail = (id, role = "employee") => request("/staff/orders/" + id, role, 200);
    const change = async (id, action, fields = {}, role = "employee", expected = 200) => {
      const version = role === "customer" ? 0 : (await detail(id, role)).order.__v ?? 0;
      return request("/staff/orders/" + id, role, expected, { action, version, ...fields });
    };
    let sequence = 0;
    async function fixture(quantity = 1, status, orderCode) {
      const sku = "ITEM" + (++sequence);
      const product = await Product.create({ name: sku, sku, price: 200, stock: 4, soldCount: quantity, category: oid(), brand: oid(), description: "Fixture" });
      const order = await Order.create({
        orderCode: orderCode || "FIX-" + sku,
        user: accounts.customer.id,
        items: [{ product: product._id, name: sku, sku, quantity, unitPrice: 200, lineTotal: 200 * quantity }],
        subtotal: 200 * quantity, shippingFee: 10, total: 200 * quantity + 10,
        customer: { name: "Buyer [sample]", address: "Fixture", phone: "0900000000" }, status,
      });
      return { id: order._id, product, order };
    }

    await t.test("roles, search, status/date filters, and private staff metadata", async () => {
      const { id, order } = await fixture();
      await request("/staff/orders", undefined, 401);
      await request("/staff/orders", "customer", 403);
      await change(id, "confirm", {}, "customer", 403);
      await change(id, "ship", {}, "employee", 409);
      const result = (await change(id, "confirm")).order;
      await change(id, "process", { version: 0 }, "employee", 409);
      assert.deepEqual(result.history.map(({ from, to }) => [from, to]), [["PENDING", "CONFIRMED"]]);
      assert.equal(result.history[0].actor, "employee");
      assert.equal(result.history[0].actorId, String(accounts.employee.id));
      const day = new Date(order.createdAt.getTime() + 7 * 3600000).toISOString().slice(0, 10);
      const filtered = await request("/staff/orders?search=%5Bsample%5D&status=CONFIRMED&cod=UNPAID&date=" + day, "admin", 200);
      assert.equal(filtered.orders.length, 1);
      assert.equal(filtered.stats.counts.CONFIRMED, 1);
      const customer = (await request("/orders/my/" + id, "customer", 200)).order;
      assert.equal(customer.status, "CONFIRMED");
      assert.equal(customer.operation, undefined);
    });

    await t.test("cancel before dispatch and resume an interrupted restock without duplication", async () => {
      const { id, product } = await fixture();
      await change(id, "cancel", { note: "confirmed", available: false }, "employee", 409);
      const save = Order.prototype.save;
      Order.prototype.save = function (...args) {
        if (this.status === "CANCELLED") throw new Error("Injected write interruption after restock");
        return save.apply(this, args);
      };
      try {
        await change(id, "cancel", { note: "Buyer requested", available: true }, "employee", 500);
      } finally {
        Order.prototype.save = save;
      }
      assert.equal((await detail(id)).order.pending, "CANCELLED");
      assert.equal((await Product.findById(product._id)).stock, 5);
      const resumed = (await change(id, "retry")).order;
      assert.equal(resumed.status, "CANCELLED");
      assert.equal(resumed.cod.state, "NOT_DUE");
      await change(id, "retry", {}, "employee", 409);
      assert.equal((await Product.findById(product._id)).stock, 5);
    });

    await t.test("two retries, return inspection and restock only sellable units", async () => {
      const { id, product } = await fixture(3);
      for (const action of ["confirm", "process", "ship"]) await change(id, action);
      await change(id, "cancel", { note: "Too late", available: true }, "admin", 409);
      await change(id, "failed", { note: "Attempt 1" });
      await change(id, "recall", { note: "Exception" }, "employee", 403);
      for (let retry = 1; retry <= 2; retry++) {
        assert.equal((await change(id, "redeliver")).order.attempts, retry + 1);
        await change(id, "failed", { note: "Retry " + retry });
      }
      assert.equal((await detail(id)).order.status, "RETURN_PENDING");
      await change(id, "redeliver", {}, "employee", 409);
      assert.equal((await Product.findById(product._id)).stock, 4);
      await change(id, "receive", { note: "Inspected", inspection: [{ received: 2, sellable: 3 }] }, "employee", 400);
      const returned = (await change(id, "receive", { note: "Inspected", inspection: [{ received: 2, sellable: 1 }] })).order;
      assert.equal(returned.status, "RETURNED");
      assert.deepEqual(returned.inspection, [{ received: 2, sellable: 1 }]);
      await change(id, "receive", { note: "Duplicate", inspection: [{ received: 2, sellable: 1 }] }, "employee", 409);
      assert.equal((await Product.findById(product._id)).stock, 5);
    });

    await t.test("delivery and COD are separate, reconciliation and exceptions are admin-only", async () => {
      const { id } = await fixture(1, "SHIPPING");
      assert.equal((await change(id, "delivered")).order.cod.state, "UNPAID");
      const review = (await change(id, "collect", { amount: 200, reference: "COD-1" })).order;
      assert.equal(review.cod.state, "REVIEW");
      await change(id, "reconcile", { note: "Approved" }, "employee", 403);
      await change(id, "reconcile", {}, "admin", 400);
      const settled = (await change(id, "reconcile", { note: "Difference confirmed" }, "admin")).order;
      assert.equal(settled.cod.state, "RECONCILED");
      assert.equal(settled.cod.amount, 200);
      const report = await request("/staff/orders?cod=RECONCILED", "employee", 200);
      assert.equal(report.stats.collected, 200);
      assert.equal(report.stats.reconciled, 200);

      const preparing = await fixture(1, "PROCESSING");
      await change(preparing.id, "cancel", { note: "Not dispatched", available: true }, "employee", 409);
      assert.equal((await change(preparing.id, "cancel", { note: "Not dispatched", available: true }, "admin")).order.status, "CANCELLED");
    });

    await t.test("checkout in progress can be viewed but cannot be processed", async () => {
      const checkoutId = oid().toHexString();
      const { id } = await fixture(1, "PENDING", "SH-" + checkoutId.toUpperCase());
      await Checkout.collection.insertOne({ _id: checkoutId, state: "committing" });
      assert.equal((await detail(id)).checkoutPending, true);
      await change(id, "confirm", {}, "employee", 409);
      await Checkout.collection.updateOne({ _id: checkoutId }, { $set: { state: "completed" } });
      assert.equal((await change(id, "confirm")).order.status, "CONFIRMED");
    });
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  }
});
