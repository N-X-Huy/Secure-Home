const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { test } = require("node:test");
const User = require("../models/user");
const Product = require("../models/product");
const Cart = require("../models/cart");
const Order = require("../models/order");
const Category = require("../models/category");
const Brand = require("../models/brand");
const { initializeCheckout } = require("../services/checkoutService");

test("staff catalogue and stock approvals on isolated MongoDB", async (t) => {
  const dbName = "secure_home_sprint4_" + randomUUID().replaceAll("-", "");
  process.env.JWT_SECRET = randomUUID();
  const app = express();
  app.use(express.json());
  for (const [path, file] of Object.entries({
    "/staff/catalog": "staffCatalog", "/staff/orders": "staffOrder", "/products": "product",
    "/categories": "category", "/brands": "brand", "/orders": "order",
  })) app.use(path, require("../routes/" + file + "Routes"));

  let server;
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017", { dbName, serverSelectionTimeoutMS: 3000 });
    await Promise.all([initializeCheckout(), Product.init(), Category.init(), Brand.init()]);
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = "http://127.0.0.1:" + server.address().port;
    const accounts = {};
    for (const role of ["customer", "employee", "admin"]) {
      const user = await User.create({ name: role, email: role + "@example.test", password: "fixture-only", role });
      accounts[role] = user;
    }
    async function send(path, role, method = "GET", body) {
      const token = role && jwt.sign({ id: String(accounts[role]._id), tokenVersion: 0 }, process.env.JWT_SECRET);
      const response = await fetch(base + path, { method, headers: {
        ...(token && { Authorization: "Bearer " + token }),
        ...(body && { "Content-Type": "application/json" }),
      }, body: body && JSON.stringify(body) });
      return { status: response.status, ...(await response.json()) };
    }
    async function request(status, ...args) {
      const data = await send(...args);
      assert.equal(data.status, status, JSON.stringify(data));
      return data;
    }

    const api = "/staff/catalog/products";
    let category, brand, product;
    const productData = () => ({
      name: "Camera test", sku: "SPRINT4-CAM", category: category._id, brand: brand._id,
      price: 2500, description: "Mô tả", images: [{ url: "/images/example.jpg" }],
    });
    await t.test("role checks and duplicate category or brand", async () => {
      await request(401, api);
      await request(403, api, "customer");
      await request(403, "/categories", "employee", "POST", { name: "Camera" });
      await request(403, "/brands", "employee", "POST", { name: "Device" });
      ({ category } = await request(201, "/categories", "admin", "POST", { name: "Camera" }));
      ({ brand } = await request(201, "/brands", "admin", "POST", { name: "Device" }));
      await request(409, "/categories", "admin", "POST", { name: " camera " });
      await request(409, "/brands", "admin", "POST", { name: "device" });
      await request(200, "/categories/" + category._id, "admin", "PUT", { description: "Updated" });
      await request(200, "/brands/" + brand._id, "admin", "PUT", { name: "Device test" });
      const options = await request(200, "/staff/catalog/options", "employee");
      assert.equal(options.categories[0].description, "Updated");
      assert.equal(options.brands[0].name, "Device test");
    });

    await t.test("employee creates and edits a product, admin controls visibility without deletion", async () => {
      await request(403, "/products", "customer", "POST", productData());
      await request(403, "/products", "employee", "POST", { ...productData(), isActive: false });
      await request(409, "/products", "employee", "POST", { ...productData(), stock: 10 });
      ({ product } = await request(201, "/products", "employee", "POST", productData()));
      const path = api + "/" + product._id;
      const publicPath = "/products/" + product._id;
      await request(200, publicPath, "employee", "PUT", { name: "Camera mới", price: 2600, description: "Đã sửa", images: [{ url: "/images/new.jpg" }] });
      await request(403, publicPath, "employee", "PUT", { isActive: false });
      await request(409, publicPath, "employee", "PUT", { stock: 100 });
      const filtered = await request(200, api + "?search=SPRINT4&category=" + category._id + "&brand=" + brand._id, "employee");
      assert.equal(filtered.products.length, 1);
      assert.equal(filtered.products[0].name, "Camera mới");
      assert.equal((await request(200, path, "employee")).product.images[0].url, "/images/new.jpg");
      await request(201, path + "/visibility", "employee", "POST", { reason: "Kiểm tra" });
      await request(409, path + "/visibility", "employee", "POST", { reason: "Trùng" });
      await request(403, path + "/visibility", "employee", "PATCH", { action: "hide" });
      await request(200, path + "/visibility", "admin", "PATCH", { action: "reject", reason: "Tiếp tục bán" });
      await request(201, path + "/visibility", "employee", "POST", { reason: "Yêu cầu mới" });
      await request(200, path + "/visibility", "admin", "PATCH", { action: "hide" });
      await request(404, publicPath);
      assert.equal((await request(200, api, "employee")).products[0].isActive, false);
      await request(200, path + "/visibility", "admin", "PATCH", { action: "show" });
      await request(200, publicPath);
    });

    const path = () => api + "/" + product._id;
    async function stockRequest(delta) {
      await request(201, path() + "/inventory", "employee", "POST", { delta, reason: "Kiểm đếm" });
      const detail = await request(200, path(), "employee");
      return detail.product.inventoryRequests.at(-1)._id;
    }
    const decide = (id, action, role = "admin") =>
      send(path() + "/inventory/" + id, role, "PATCH", { action, reason: "Đã kiểm tra" });

    await t.test("stock requests, rejection, low-stock filters and atomic approval", async () => {
      await request(400, path() + "/inventory", "employee", "POST", { delta: 1.5, reason: "Invalid" });
      const entry = await stockRequest(1);
      assert.equal((await decide(entry, "approve", "employee")).status, 403);
      assert.equal((await request(200, api + "?stock=pending", "employee")).products.length, 1);
      const results = await Promise.all([decide(entry, "approve"), decide(entry, "approve")]);
      assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
      assert.equal((await Product.findById(product._id)).stock, 1);
      assert.equal((await request(200, api + "?stock=low", "employee")).products.length, 1);
      const negative = await stockRequest(-2);
      assert.equal((await decide(negative, "approve")).status, 409);
      assert.equal((await decide(negative, "reject")).status, 200);
      const detail = await request(200, path(), "employee");
      assert.equal(detail.history[0].stockBefore, 0);
      assert.equal(detail.history[0].stockAfter, 1);
      assert.equal(detail.history[0].by, "admin");
      assert.equal(detail.product.inventoryRequests.at(-1).decisionReason, "Đã kiểm tra");
      assert.equal((await request(200, "/products/" + product._id)).product.inventoryRequests, undefined);
    });

    await t.test("checkout competes with a decrease and returns appear exactly once", async () => {
      const negative = await stockRequest(-1);
      const user = accounts.customer._id;
      await Cart.create({ user, items: [{ product: product._id, quantity: 1 }] });
      const quote = () => request(200, "/orders/checkout/quote", "customer");
      const checkout = (data) => send("/orders/checkout", "customer", "POST", {
        key: randomUUID(), quote: data.quote, name: "Buyer", phone: "0900000000", address: "Test address",
      });
      const quoted = await quote();
      const [adjustment, purchase] = await Promise.all([decide(negative, "approve"), checkout(quoted)]);
      const checkoutWon = purchase.state === "completed";
      assert.equal(Number(adjustment.status === 200) + Number(checkoutWon), 1);
      assert.equal((await Product.findById(product._id)).stock, 0);
      if (!checkoutWon) {
        assert.equal((await decide(await stockRequest(1), "approve")).status, 200);
      }
      const order = checkoutWon ? purchase.order : (await checkout(await quote())).order;
      assert.ok(order);
      await request(200, "/staff/orders/" + order._id, "employee", "PATCH", {
        action: "cancel", note: "Fixture return", available: true, version: order.__v,
      });
      await request(409, "/staff/orders/" + order._id, "employee", "PATCH", {
        action: "cancel", note: "Duplicate", available: true, version: order.__v,
      });
      const detail = await request(200, path(), "employee");
      assert.equal(detail.product.stock, 1);
      assert.equal(detail.history.filter((row) => row.kind === "sale").length, 1);
      assert.equal(detail.history.filter((row) => row.kind === "return").length, 1);
      await request(200, "/products/" + product._id, "admin", "DELETE");
      assert.ok(await Product.exists({ _id: product._id }));
      assert.ok(await Order.exists({ _id: order._id, "items.product": product._id }));
      await request(404, "/products/" + product._id);
    });

    await t.test("only admins can delete archived, unreferenced catalog options", async () => {
      const unusedCategory = await Category.create({ name: "Unused category" });
      const unusedBrand = await Brand.create({ name: "Unused brand", isActive: false });
      const categoryUrl = "/staff/catalog/options/categories/" + unusedCategory._id;
      const brandUrl = "/staff/catalog/options/brands/" + unusedBrand._id;
      await request(403, brandUrl, "employee", "DELETE");
      await request(403, brandUrl, "customer", "DELETE");
      await request(409, categoryUrl, "admin", "DELETE");
      await request(200, "/categories/" + unusedCategory._id, "admin", "PUT", { isActive: false });
      await request(400, "/products", "employee", "POST", { ...productData(), category: unusedCategory._id });
      await request(200, categoryUrl, "admin", "DELETE");
      await request(200, brandUrl, "admin", "DELETE");
      assert.equal(await Category.exists({ _id: unusedCategory._id }), null);
      assert.equal(await Brand.exists({ _id: unusedBrand._id }), null);
      await request(200, "/brands/" + brand._id, "admin", "PUT", { isActive: false });
      await request(409, "/staff/catalog/options/brands/" + brand._id, "admin", "DELETE");
      assert.ok(await Product.exists({ _id: product._id, brand: brand._id }));
    });
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  }
});
