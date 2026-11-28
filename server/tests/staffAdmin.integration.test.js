const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { test } = require("node:test");
const User = require("../models/user");
const Order = require("../models/order");
const Product = require("../models/product");

test("Sprint 5 reports and employee lifecycle in isolated MongoDB", async (t) => {
  const dbName = "secure_home_sprint5_" + randomUUID().replaceAll("-", "");
  process.env.JWT_SECRET = randomUUID();
  const app = express();
  app.use(express.json());
  app.use("/auth", require("../routes/authRoutes"));
  app.use("/staff/admin", require("../routes/staffAdminRoutes"));
  let server;
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017", { dbName, serverSelectionTimeoutMS: 3000 });
    await User.init();
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = "http://127.0.0.1:" + server.address().port;
    const admin = await User.create({ name: "Administrator", email: "admin@example.test", password: "fixture", role: "admin" });
    const adminToken = jwt.sign({ id: String(admin._id) }, process.env.JWT_SECRET);
    const root = "/staff/admin";

    async function request(status, path, { token, method = "GET", body } = {}) {
      const response = await fetch(base + path, {
        method,
        headers: {
          ...(token && { Authorization: "Bearer " + token }),
          ...(body && { "Content-Type": "application/json" }),
        },
        body: body && JSON.stringify(body),
      });
      const data = await response.json();
      assert.equal(response.status, status, JSON.stringify(data));
      return data;
    }
    const post = (status, path, body, token) => request(status, path, { method: "POST", body, token });
    const patch = (status, path, body, token = adminToken) => request(status, path, { method: "PATCH", body, token });
    const read = (status, path, token = adminToken) => request(status, root + path, { token });

    await t.test("registration, login, logout and Admin-only employee management", async () => {
      const customer = { name: "Fixture Customer", email: "customer@example.test", password: "test-pass" };
      const created = await post(201, "/auth/register", { ...customer, role: "admin" });
      assert.equal(created.user.role, "customer");
      const { token: customerToken } = await post(200, "/auth/login", customer);
      await read(403, "/reports", customerToken);
      await read(403, "/employees", customerToken);
      await post(200, "/auth/logout", {}, customerToken);
      await request(401, "/auth/me", { token: customerToken });

      const data = { name: "Fixture Employee", email: "employee@example.test", password: "test-pass", role: "admin" };
      const { employee } = await post(201, root + "/employees", data, adminToken);
      assert.equal(employee.isActive, true);
      assert.equal(employee.password, undefined);
      assert.equal(employee.tokenVersion, undefined);
      assert.equal((await User.findById(employee._id)).role, "employee");
      await post(409, root + "/employees", { ...data, email: data.email.toUpperCase() }, adminToken);
      const { token: employeeToken } = await post(200, "/auth/login", data);
      await read(403, "/employees", employeeToken);
      await read(403, "/reports", employeeToken);
      await patch(403, root + "/employees/" + employee._id, { isActive: false }, employeeToken);
      const list = await read(200, "/employees?search=EMPLOYEE");
      assert.equal(list.pagination.total, 1);
      assert.equal(list.employees[0].email, data.email);
      assert.equal(list.employees[0].password, undefined);
      await patch(404, root + "/employees/" + admin._id, { isActive: false });
      const path = root + "/employees/" + employee._id;
      const edited = await patch(200, path, { name: "Changed Employee", email: "changed@example.test" });
      assert.equal(edited.employee.name, "Changed Employee");
      const current = { ...data, email: edited.employee.email };
      assert.equal((await patch(200, path, { isActive: false })).employee.isActive, false);
      await post(401, "/auth/login", current);
      await request(401, "/auth/me", { token: employeeToken });
      await patch(200, path, { isActive: true });
      await request(401, "/auth/me", { token: employeeToken });
      const { token: fresh } = await post(200, "/auth/login", current);
      await request(200, "/auth/me", { token: fresh });
    });

    await t.test("report date boundaries, COD reconciliation and stock movements without duplication", async () => {
      const id = () => new mongoose.Types.ObjectId();
      const product = id();
      const at = new Date("2026-11-27T17:00:00Z");
      const before = new Date("2026-11-27T16:59:59Z");
      const after = new Date("2026-11-28T17:00:00Z");
      let sequence = 0;
      function order(status, total, date, operation, quantity = 1) {
        return {
          orderCode: "FIX-" + (++sequence), user: id(), status, total, subtotal: total, shippingFee: 0,
          items: [{ product, name: "Fixture", sku: "SKU", quantity, unitPrice: total, lineTotal: total }],
          customer: { name: "Buyer", phone: "0900000000", address: "Fixture" },
          createdAt: date, operation,
        };
      }
      await Order.create([
        order("DELIVERED", 100, at, { cod: { state: "RECONCILED", amount: 95 }, history: [
          { type: "cod", to: "COLLECTED", at }, { type: "cod", to: "RECONCILED", at },
        ] }),
        order("DELIVERED", 50, at, { cod: { state: "REVIEW", amount: 45 } }),
        order("PENDING", 40, at),
        order("CANCELLED", 60, at, { cod: { state: "NOT_DUE" }, inspection: [{ sellable: 2 }], history: [
          { type: "order", to: "CANCELLED", at }, { type: "cod", to: "NOT_DUE", at },
        ] }, 2),
        order("RETURNED", 70, before, { inspection: [{ sellable: 1 }], history: [{ type: "order", to: "RETURNED", at }] }, 3),
        order("PENDING", 1000, after),
      ]);
      const row = (name, stock, isActive = true) => ({
        name, sku: name.toUpperCase(), stock, price: 10, category: id(), brand: id(), description: "Fixture", isActive,
      });
      await Product.create([
        { ...row("Primary", 0), _id: product, inventoryRequests: [
          { status: "approved", delta: 3, decidedAt: at }, { status: "approved", delta: -2, decidedAt: at },
          { status: "rejected", delta: 10, decidedAt: at }, { status: "approved", delta: 9, decidedAt: after },
        ] },
        row("Low", 2), row("Stocked", 8), row("Archived", 0, false),
      ]);

      await read(400, "/reports?from=2026-02-30");
      await read(400, "/reports?from=2026-11-29&to=2026-11-28");
      const report = await read(200, "/reports?from=2026-11-28&to=2026-11-28");
      assert.deepEqual(report.orders, { total: 4, value: 250, statuses: { DELIVERED: 2, PENDING: 1, CANCELLED: 1 } });
      assert.deepEqual(report.cod, { expected: 190, toCollect: 40, collected: 140, reconciled: 95, unreconciled: 45, difference: 10 });
      assert.deepEqual(report.inventory.movement, { increase: 3, decrease: 2, sales: 5, returns: 3 });
      assert.deepEqual([report.inventory.total, report.inventory.active, report.inventory.available, report.inventory.low, report.inventory.out], [4, 3, 1, 1, 1]);
      assert.deepEqual(report.inventory.attention.map((x) => x.name), ["Primary", "Low"]);
    });
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  }
});
