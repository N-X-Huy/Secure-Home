const mongoose = require("mongoose");
const Product = require("../models/product");
const Order = require("../models/order");
const Category = require("../models/category");
const Brand = require("../models/brand");

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

const validId = mongoose.isObjectIdOrHexString;
const actor = (req) => req.user.name;
function reasonOf(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 400) {
    fail(400, "Cần nhập lý do, tối đa 400 ký tự.");
  }
  return value.trim();
}
function productId(req) {
  if (!validId(req.params.id)) fail(404, "Không tìm thấy sản phẩm.");
  return req.params.id;
}

async function options(_req, res) {
  const [categories, brands] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Brand.find().sort({ name: 1 }).lean(),
  ]);
  res.json({ categories, brands });
}

async function deleteArchivedOption(req, res) {
  const { kind, id } = req.params;
  if (!validId(id) || !["categories", "brands"].includes(kind)) {
    fail(404, "Không tìm thấy danh mục hoặc thương hiệu.");
  }
  const [Model, field] = kind === "categories" ? [Category, "category"] : [Brand, "brand"];
  const item = await Model.findById(id).select("isActive").lean();
  if (!item) fail(404, "Không tìm thấy danh mục hoặc thương hiệu.");
  if (item.isActive !== false) fail(409, "Hãy lưu trữ mục này trước khi xóa.");

  const [product, order] = await Promise.all([
    Product.exists({ [field]: id }),
    Order.exists({ ["items." + field]: { $in: [item._id, id] } }),
  ]);
  if (product || order) {
    fail(409, "Mục này còn được sản phẩm hoặc đơn hàng sử dụng. Hãy giữ lại ở trạng thái lưu trữ.");
  }
  const result = await Model.deleteOne({ _id: id, isActive: false });
  if (!result.deletedCount) fail(409, "Mục này vừa thay đổi. Hãy tải lại.");
  res.json({ message: "Đã xóa mục lưu trữ." });
}

async function list(req, res) {
  const { category, brand, search, stock, page } = req.query;
  const filter = {};
  for (const [key, value] of Object.entries({ category, brand })) {
    if (!value) continue;
    if (typeof value !== "string" || !validId(value)) fail(400, "Bộ lọc không hợp lệ.");
    filter[key] = value;
  }
  if (typeof search === "string" && search.trim()) {
    const keyword = search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = ["name", "sku"].map((key) => ({ [key]: { $regex: keyword, $options: "i" } }));
  }
  if (stock === "low") filter.$expr = { $and: [
    { $gt: ["$stock", 0] }, { $lte: ["$stock", { $ifNull: ["$lowStockThreshold", 5] }] },
  ] };
  if (stock === "out") filter.stock = 0;
  if (stock === "pending") filter["inventoryRequests.status"] = "pending";
  if (req.query.visibility === "pending") filter["visibilityRequest.status"] = "pending";
  const current = Math.min(10000, Math.max(1, Number.parseInt(page, 10) || 1));
  const limit = 20;
  const [products, total] = await Promise.all([
    Product.find(filter).select("name sku price category brand stock lowStockThreshold isActive +visibilityRequest")
      .populate("category brand", "name").sort({ createdAt: -1, _id: -1 }).skip((current - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ products, pagination: { page: current, total, totalPages: Math.ceil(total / limit) } });
}

async function detail(req, res) {
  const id = productId(req);
  const [product, orders] = await Promise.all([
    Product.findById(id).select("+inventoryRequests +visibilityRequest").lean(),
    Order.find({ "items.product": id }).select("orderCode items createdAt +operation")
      .sort({ createdAt: -1, _id: -1 }).limit(30).lean(),
  ]);
  if (!product) fail(404, "Không tìm thấy sản phẩm.");
  const history = [];
  for (const order of orders) {
    const lines = order.items.map((item, index) => ({ item, index })).filter(({ item }) => String(item.product) === String(product._id));
    const sold = lines.reduce((sum, { item }) => sum + item.quantity, 0);
    history.push({ kind: "sale", delta: -sold, at: order.createdAt, orderCode: order.orderCode });
    const resolved = order.operation?.history?.find((event) => event.type === "order" && ["CANCELLED", "RETURNED"].includes(event.to));
    if (resolved && order.operation.inspection) {
      const returned = lines.reduce((sum, { index }) => sum + (order.operation.inspection[index]?.sellable || 0), 0);
      if (returned) history.push({
        kind: "return", delta: returned, at: resolved.at, by: resolved.actor, orderCode: order.orderCode,
      });
    }
  }
  for (const change of product.inventoryRequests || []) {
    if (change.status === "approved") history.push({
      kind: "adjustment", delta: change.delta, at: change.decidedAt, by: change.decidedBy,
      reason: change.reason, stockBefore: change.stockBefore, stockAfter: change.stockAfter,
    });
  }
  history.sort((a, b) => new Date(b.at) - new Date(a.at));
  res.json({ product, history: history.slice(0, 40) });
}

async function requestHide(req, res) {
  const id = productId(req);
  const reason = reasonOf(req.body?.reason);
  const result = await Product.updateOne(
    { _id: id, isActive: true, "visibilityRequest.status": { $ne: "pending" } },
    { $set: { visibilityRequest: { status: "pending", reason, requestedBy: actor(req),
      requestedById: req.user.id, requestedAt: new Date() } } },
  );
  if (!result.matchedCount) fail(409, "Sản phẩm đã ẩn hoặc đang có yêu cầu chờ duyệt.");
  res.status(201).json({ message: "Đã gửi yêu cầu ẩn sản phẩm." });
}

async function setVisibility(req, res) {
  const id = productId(req);
  const action = req.body?.action;
  if (!["hide", "show", "reject"].includes(action)) fail(400, "Quyết định hiển thị không hợp lệ.");
  const filter = { _id: id };
  const $set = {};
  if (action !== "reject") $set.isActive = action === "show";
  if (action === "show") {
    filter["visibilityRequest.status"] = { $ne: "pending" };
  } else if (action === "reject") {
    filter["visibilityRequest.status"] = "pending";
    $set["visibilityRequest.status"] = "rejected";
    $set["visibilityRequest.decisionReason"] = reasonOf(req.body?.reason);
  } else {
    // Close a pending request and hide the product in the same document update.
    const result = await Product.updateOne(
      { _id: id, "visibilityRequest.status": "pending" },
      { $set: { isActive: false, "visibilityRequest.status": "approved",
        "visibilityRequest.decidedBy": actor(req), "visibilityRequest.decidedById": req.user.id,
        "visibilityRequest.decidedAt": new Date() } },
    );
    if (result.matchedCount) return res.json({ message: "Đã duyệt yêu cầu và ẩn sản phẩm." });
    filter["visibilityRequest.status"] = { $ne: "pending" };
  }
  if (action === "reject") {
    $set["visibilityRequest.decidedBy"] = actor(req);
    $set["visibilityRequest.decidedById"] = req.user.id;
    $set["visibilityRequest.decidedAt"] = new Date();
  }
  const result = await Product.updateOne(filter, { $set });
  if (!result.matchedCount) fail(409, "Sản phẩm hoặc yêu cầu đã thay đổi. Hãy tải lại.");
  res.json({ message: "Đã cập nhật trạng thái hiển thị." });
}

async function requestInventory(req, res) {
  const id = productId(req);
  const { delta, reason } = req.body || {};
  if (!Number.isSafeInteger(delta) || delta === 0) fail(400, "Mức điều chỉnh phải là số nguyên khác 0.");
  const result = await Product.updateOne({ _id: id }, { $push: { inventoryRequests: {
    delta, reason: reasonOf(reason), status: "pending", requestedBy: actor(req),
    requestedById: req.user.id, requestedAt: new Date(),
  } } });
  if (!result.matchedCount) fail(404, "Không tìm thấy sản phẩm.");
  res.status(201).json({ message: "Đã gửi yêu cầu điều chỉnh tồn." });
}

async function decideInventory(req, res) {
  const id = productId(req);
  const requestId = req.params.requestId;
  const { action, reason } = req.body || {};
  if (!validId(requestId) || !["approve", "reject"].includes(action)) fail(400, "Quyết định điều chỉnh không hợp lệ.");
  const product = await Product.findById(id).select("stock +inventoryRequests").lean();
  const entry = product?.inventoryRequests?.find((item) => String(item._id) === requestId);
  if (!entry || entry.status !== "pending") fail(409, "Yêu cầu không còn chờ duyệt.");
  const approved = action === "approve";
  const filter = { _id: id, inventoryRequests: { $elemMatch: { _id: requestId, status: "pending" } } };
  const $set = {
    "inventoryRequests.$.status": approved ? "approved" : "rejected",
    "inventoryRequests.$.decidedBy": actor(req),
    "inventoryRequests.$.decidedById": req.user.id,
    "inventoryRequests.$.decidedAt": new Date(),
  };
  if (approved) {
    const after = product.stock + entry.delta;
    if (!Number.isSafeInteger(product.stock) || !Number.isSafeInteger(after) || after < 0) {
      fail(409, "Số tồn sau điều chỉnh phải là số nguyên không âm.");
    }
    filter.stock = product.stock;
    $set["inventoryRequests.$.stockBefore"] = product.stock;
    $set["inventoryRequests.$.stockAfter"] = after;
  } else {
    $set["inventoryRequests.$.decisionReason"] = reasonOf(reason);
  }
  const result = await Product.updateOne(filter, {
    $set, ...(approved && { $inc: { stock: entry.delta } }),
  });
  if (!result.matchedCount) fail(409, "Tồn kho hoặc yêu cầu vừa thay đổi. Hãy kiểm tra rồi thử lại.");
  res.json({ message: approved ? "Đã duyệt và cập nhật tồn kho." : "Đã từ chối yêu cầu." });
}

module.exports = { options, deleteArchivedOption, list, detail, requestHide, setVisibility, requestInventory, decideInventory };
