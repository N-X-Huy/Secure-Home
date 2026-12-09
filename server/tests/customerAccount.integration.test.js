const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { test } = require("node:test");
const User = require("../models/user");
const Order = require("../models/order");
const Product = require("../models/product");
const Review = require("../models/review");

test("customer profile, self-service cancel and product reviews in isolated MongoDB", async (t) => {
  const dbName = "secure_home_account_" + randomUUID().replaceAll("-", "");
  process.env.JWT_SECRET = randomUUID();
  const app = express();
  app.use(express.json());
  app.use("/auth", require("../routes/authRoutes"));
  app.use("/orders", require("../routes/orderRoutes"));
  app.use("/reviews", require("../routes/reviewRoutes"));
  app.use("/products", require("../routes/productRoutes"));
  let server;
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017", {
      dbName,
      serverSelectionTimeoutMS: 3000,
    });
    await Review.init();
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = "http://127.0.0.1:" + server.address().port;
    const oid = () => new mongoose.Types.ObjectId();
    const sign = (user) =>
      jwt.sign(
        { id: String(user._id), tokenVersion: user.tokenVersion ?? 0 },
        process.env.JWT_SECRET,
      );

    async function account(role = "customer", name = role) {
      const user = await User.create({
        name,
        email: randomUUID() + "@example.test",
        password: "fixture-only",
        role,
      });
      return { id: String(user._id), token: sign(user), user };
    }
    async function request(method, path, who, body) {
      const token = typeof who === "string" ? who : who?.token;
      const response = await fetch(base + path, {
        method,
        headers: {
          ...(token && { Authorization: "Bearer " + token }),
          ...(body && { "Content-Type": "application/json" }),
        },
        body: body && JSON.stringify(body),
      });
      return { status: response.status, ...(await response.json()) };
    }
    let sequence = 0;
    async function product(stock = 5) {
      const sku = "ACC" + ++sequence;
      return Product.create({
        name: sku,
        sku,
        price: 200,
        stock,
        category: oid(),
        brand: oid(),
        description: "Fixture",
      });
    }
    async function order(owner, item, status = "PENDING", quantity = 2) {
      return Order.create({
        orderCode: "FIX-" + randomUUID().slice(0, 8),
        user: owner.id,
        items: [
          {
            product: item._id,
            name: item.name,
            sku: item.sku,
            quantity,
            unitPrice: 200,
            lineTotal: 200 * quantity,
          },
        ],
        subtotal: 200 * quantity,
        shippingFee: 10,
        total: 200 * quantity + 10,
        customer: { name: "Buyer", address: "Fixture", phone: "0900000000" },
        status,
      });
    }

    await t.test(
      "profile update validates input and returns safe fields",
      async () => {
        const me = await account();
        assert.equal(
          (await request("PATCH", "/auth/me", null, { name: "X" })).status,
          401,
        );
        assert.equal((await request("PATCH", "/auth/me", me, {})).status, 400);
        assert.equal(
          (await request("PATCH", "/auth/me", me, { name: "A" })).status,
          400,
        );
        assert.equal(
          (await request("PATCH", "/auth/me", me, { phone: "abc" })).status,
          400,
        );

        const saved = await request("PATCH", "/auth/me", me, {
          name: "  Nguyễn Văn Huy ",
          phone: "0901 234 567",
          address: "12 Lê Duẩn, Buôn Ma Thuột",
          role: "admin",
          email: "evil@example.test",
        });
        assert.equal(saved.status, 200);
        assert.equal(saved.user.name, "Nguyễn Văn Huy");
        assert.equal(saved.user.phone, "0901 234 567");
        assert.equal(
          saved.user.role,
          "customer",
          "role không được đổi qua hồ sơ",
        );
        assert.notEqual(saved.user.email, "evil@example.test");
        assert.equal(saved.user.password, undefined);

        const profile = await request("GET", "/auth/me", me);
        assert.equal(profile.user.address, "12 Lê Duẩn, Buôn Ma Thuột");
        const cleared = await request("PATCH", "/auth/me", me, { phone: "" });
        assert.equal(cleared.user.phone, undefined);
      },
    );

    await t.test(
      "password change revokes old sessions and issues a fresh token",
      async () => {
        const email = randomUUID() + "@example.test";
        await request("POST", "/auth/register", null, {
          name: "Pass Tester",
          email,
          password: "old-password",
        });
        const login = await request("POST", "/auth/login", null, {
          email,
          password: "old-password",
        });
        const oldToken = login.token;

        assert.equal(
          (
            await request("PATCH", "/auth/me/password", oldToken, {
              currentPassword: "wrong",
              newPassword: "new-password",
            })
          ).status,
          400,
        );
        assert.equal(
          (
            await request("PATCH", "/auth/me/password", oldToken, {
              currentPassword: "old-password",
              newPassword: "123",
            })
          ).status,
          400,
        );
        assert.equal(
          (
            await request("PATCH", "/auth/me/password", oldToken, {
              currentPassword: "old-password",
              newPassword: "old-password",
            })
          ).status,
          400,
        );

        const changed = await request("PATCH", "/auth/me/password", oldToken, {
          currentPassword: "old-password",
          newPassword: "new-password",
        });
        assert.equal(changed.status, 200);
        assert.ok(changed.token);
        assert.equal(
          (await request("GET", "/auth/me", oldToken)).status,
          401,
          "token cũ phải bị thu hồi",
        );
        assert.equal(
          (await request("GET", "/auth/me", changed.token)).status,
          200,
        );
        assert.equal(
          (
            await request("POST", "/auth/login", null, {
              email,
              password: "old-password",
            })
          ).status,
          401,
        );
        assert.equal(
          (
            await request("POST", "/auth/login", null, {
              email,
              password: "new-password",
            })
          ).status,
          200,
        );
      },
    );

    await t.test(
      "login lockout only counts failures and is per email",
      async () => {
        const email = randomUUID() + "@example.test";
        await request("POST", "/auth/register", null, {
          name: "Lock Tester",
          email,
          password: "right-password",
        });
        for (let i = 0; i < 10; i += 1) {
          assert.equal(
            (
              await request("POST", "/auth/login", null, {
                email,
                password: "bad-password",
              })
            ).status,
            401,
          );
        }
        const blocked = await request("POST", "/auth/login", null, {
          email,
          password: "right-password",
        });
        assert.equal(blocked.status, 429);
        assert.match(blocked.message, /thử lại sau/);
        const other = randomUUID() + "@example.test";
        await request("POST", "/auth/register", null, {
          name: "Other",
          email: other,
          password: "right-password",
        });
        assert.equal(
          (
            await request("POST", "/auth/login", null, {
              email: other,
              password: "right-password",
            })
          ).status,
          200,
        );
      },
    );

    await t.test(
      "customer can cancel only a pending own order and stock is restored once",
      async () => {
        const owner = await account();
        const stranger = await account();
        const item = await product(5);
        const pending = await order(owner, item, "PENDING", 2);

        assert.equal(
          (await request("POST", `/orders/my/${pending._id}/cancel`, stranger))
            .status,
          404,
        );
        assert.equal(
          (await request("POST", `/orders/my/${pending._id}/cancel`, null))
            .status,
          401,
        );
        assert.equal(
          (
            await request("POST", `/orders/my/${pending._id}/cancel`, owner, {
              reason: "x".repeat(301),
            })
          ).status,
          400,
        );

        const before = await request("GET", `/orders/my/${pending._id}`, owner);
        assert.equal(before.order.canCancel, true);
        assert.equal(
          before.order.operation,
          undefined,
          "không lộ dữ liệu nội bộ",
        );

        const cancelled = await request(
          "POST",
          `/orders/my/${pending._id}/cancel`,
          owner,
          { reason: "Đặt nhầm" },
        );
        assert.equal(cancelled.status, 200, JSON.stringify(cancelled));
        assert.equal(cancelled.order.status, "CANCELLED");
        assert.equal(cancelled.order.canCancel, false);
        assert.equal((await Product.findById(item._id)).stock, 7);

        const again = await request(
          "POST",
          `/orders/my/${pending._id}/cancel`,
          owner,
        );
        assert.equal(again.status, 409);
        assert.equal(
          (await Product.findById(item._id)).stock,
          7,
          "không hoàn tồn lần hai",
        );

        const detail = await request("GET", `/orders/my/${pending._id}`, owner);
        assert.deepEqual(
          detail.order.timeline.map((e) => [e.from, e.to]),
          [["PENDING", "CANCELLED"]],
        );
        assert.deepEqual(
          Object.keys(detail.order.timeline[0]).sort(),
          ["at", "from", "to"],
          "timeline không lộ tên nhân viên/ghi chú",
        );
        assert.ok(
          !JSON.stringify(detail).includes("Đặt nhầm"),
          "lý do hủy chỉ dành cho nhân viên",
        );

        const confirmed = await order(owner, item, "CONFIRMED", 1);
        assert.equal(
          (await request("POST", `/orders/my/${confirmed._id}/cancel`, owner))
            .status,
          409,
        );
        assert.equal(
          (await request("GET", `/orders/my/${confirmed._id}`, owner)).order
            .canCancel,
          false,
        );
        assert.equal((await Product.findById(item._id)).stock, 7);
      },
    );

    await t.test(
      "only buyers of a delivered order can review, one review each, rating kept in sync",
      async () => {
        const buyer = await account("customer", "Người Mua");
        const second = await account("customer", "Người Mua Hai");
        const nonBuyer = await account("customer", "Chưa Mua");
        const staff = await account("employee");
        const admin = await account("admin");
        const item = await product(5);
        const path = `/reviews/product/${item._id}`;

        assert.equal(
          (await request("GET", path)).status,
          200,
          "xem đánh giá là công khai",
        );
        assert.equal(
          (await request("GET", `/reviews/product/${oid()}`)).status,
          404,
        );
        assert.equal(
          (await request("PUT", path, null, { rating: 5 })).status,
          401,
        );
        assert.equal(
          (await request("PUT", path, staff, { rating: 5 })).status,
          403,
        );
        assert.deepEqual(
          (({ canReview, review }) => ({ canReview, review }))(
            await request("GET", path + "/mine", nonBuyer),
          ),
          { canReview: false, review: null },
        );

        await order(buyer, item, "PENDING");
        assert.equal(
          (await request("PUT", path, buyer, { rating: 5 })).status,
          403,
          "đơn chưa giao thì chưa được đánh giá",
        );
        await order(buyer, item, "DELIVERED");
        await order(second, item, "DELIVERED");
        assert.equal(
          (await request("GET", path + "/mine", buyer)).canReview,
          true,
        );

        assert.equal(
          (await request("PUT", path, buyer, { rating: 0 })).status,
          400,
        );
        assert.equal(
          (await request("PUT", path, buyer, { rating: 3.5 })).status,
          400,
        );
        assert.equal(
          (await request("PUT", path, buyer, { rating: "abc" })).status,
          400,
        );
        assert.equal(
          (
            await request("PUT", path, buyer, {
              rating: 4,
              comment: "a".repeat(1001),
            })
          ).status,
          400,
        );
        assert.equal(
          (await request("PUT", path, nonBuyer, { rating: 5 })).status,
          403,
        );

        assert.equal(
          (
            await request("PUT", path, buyer, {
              rating: 5,
              comment: "  Camera rất tốt  ",
            })
          ).status,
          200,
        );
        assert.equal(
          (
            await request("PUT", path, second, {
              rating: 2,
              comment: "Tạm được",
            })
          ).status,
          200,
        );
        let stored = await Product.findById(item._id);
        assert.equal(stored.reviewCount, 2);
        assert.equal(stored.averageRating, 3.5);

        assert.equal(
          (await request("PUT", path, buyer, { rating: 4, comment: "Đã sửa" }))
            .status,
          200,
        );
        assert.equal(
          await Review.countDocuments({ product: item._id }),
          2,
          "sửa đánh giá không tạo bản ghi mới",
        );
        stored = await Product.findById(item._id);
        assert.equal(stored.averageRating, 3);

        const listing = await request("GET", path);
        assert.equal(listing.summary.count, 2);
        assert.equal(listing.summary.average, 3);
        assert.deepEqual(listing.summary.distribution, {
          1: 0,
          2: 1,
          3: 0,
          4: 1,
          5: 0,
        });
        assert.equal(
          listing.reviews[0].user,
          undefined,
          "không lộ id người dùng",
        );
        assert.ok(
          listing.reviews.some(
            (r) => r.comment === "Đã sửa" && r.authorName === "Người Mua",
          ),
        );

        const mine = await request("GET", path + "/mine", buyer);
        assert.equal(mine.review.rating, 4);
        const theirs = listing.reviews.find(
          (r) => r.authorName === "Người Mua Hai",
        );
        assert.equal(
          (await request("DELETE", `/reviews/${theirs._id}`, buyer)).status,
          403,
          "không xóa được đánh giá của người khác",
        );
        assert.equal(
          (await request("DELETE", `/reviews/${theirs._id}`, staff)).status,
          403,
        );
        assert.equal(
          (await request("DELETE", `/reviews/${theirs._id}`, admin)).status,
          200,
          "admin được gỡ đánh giá",
        );
        stored = await Product.findById(item._id);
        assert.equal(stored.reviewCount, 1);
        assert.equal(stored.averageRating, 4);

        const own = listing.reviews.find((r) => r.authorName === "Người Mua");
        assert.equal(
          (await request("DELETE", `/reviews/${own._id}`, buyer)).status,
          200,
        );
        stored = await Product.findById(item._id);
        assert.equal(stored.reviewCount, 0);
        assert.equal(stored.averageRating, 0);
      },
    );

    await t.test("public catalog can hide out-of-stock products", async () => {
      const marker = "INSTOCK-" + randomUUID().slice(0, 6);
      const available = await Product.create({
        name: marker + " có",
        sku: marker + "A",
        price: 100,
        stock: 3,
        category: oid(),
        brand: oid(),
        description: "x",
      });
      const soldOut = await Product.create({
        name: marker + " hết",
        sku: marker + "B",
        price: 100,
        stock: 0,
        category: oid(),
        brand: oid(),
        description: "x",
      });
      const all = await request("GET", "/products?limit=48");
      const ids = all.products.map((p) => p._id);
      assert.ok(
        ids.includes(String(available._id)) &&
          ids.includes(String(soldOut._id)),
      );
      const filtered = await request("GET", "/products?limit=48&inStock=true");
      const filteredIds = filtered.products.map((p) => p._id);
      assert.ok(filteredIds.includes(String(available._id)));
      assert.ok(!filteredIds.includes(String(soldOut._id)));
    });
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
});
