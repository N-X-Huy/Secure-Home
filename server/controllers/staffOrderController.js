const mongoose = require("mongoose");
const Order = require("../models/order");
const Product = require("../models/product");
const Checkout = require("../models/checkout");

const orderStatuses = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPING",
  "DELIVERED",
  "CANCELLED",
  "DELIVERY_FAILED",
  "RETURN_PENDING",
  "RETURNED",
];
const codStatuses = ["UNPAID", "COLLECTED", "RECONCILED", "REVIEW", "NOT_DUE"];
const canCancel = ["PENDING", "CONFIRMED"];
const nextAction = {
  PENDING: "confirm",
  CONFIRMED: "process",
  PROCESSING: "ship",
};
const nextStatus = {
  confirm: "CONFIRMED",
  process: "PROCESSING",
  ship: "SHIPPING",
};
const closed = ["CANCELLED", "RETURNED"];
const fail = (status, message) => Object.assign(new Error(message), { status });
const conflict = (message = "Thao tác không hợp lệ với trạng thái hiện tại.") =>
  fail(409, message);
const operation = (order) => order.operation || {};
const defaultCod = (order) =>
  closed.includes(order.status) ? "NOT_DUE" : "UNPAID";
const codOf = (order) => operation(order).cod || { state: defaultCod(order) };

function serialize(order) {
  const { operation: details, ...data } = order;
  return {
    ...data,
    cod: codOf(order),
    attempts: details?.attempts || 0,
    history: details?.history || [],
    inspection: details?.inspection,
    pending: details?.pending?.status,
  };
}

async function list(req, res) {
  const { status, cod, date, search, page } = req.query;
  const filter = {};
  if (status) {
    if (!orderStatuses.includes(status))
      throw fail(400, "Trạng thái đơn không hợp lệ.");
    filter.status = status;
  }
  if (cod) {
    if (!codStatuses.includes(cod))
      throw fail(400, "Trạng thái COD không hợp lệ.");
    const legacy = cod === "NOT_DUE" ? { $in: closed } : { $nin: closed };
    filter.$and = [
      ...(filter.status ? [{ status: filter.status }] : []),
      {
        $or: [
          { "operation.cod.state": cod },
          ...(["UNPAID", "NOT_DUE"].includes(cod)
            ? [{ "operation.cod.state": null, status: legacy }]
            : []),
        ],
      },
    ];
    delete filter.status;
  }
  if (typeof search === "string" && search.trim()) {
    const literal = search
      .trim()
      .slice(0, 80)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = ["orderCode", "customer.name", "customer.phone"].map(
      (key) => ({
        [key]: { $regex: literal, $options: "i" },
      }),
    );
  }
  if (date) {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date))
      throw fail(400, "Ngày không hợp lệ.");
    const start = new Date(date + "T00:00:00+07:00");
    if (
      !Number.isFinite(start.getTime()) ||
      new Date(start.getTime() + 7 * 3600000).toISOString().slice(0, 10) !==
        date
    ) {
      throw fail(400, "Ngày không hợp lệ.");
    }
    filter.createdAt = {
      $gte: start,
      $lt: new Date(start.getTime() + 86400000),
    };
  }
  const currentPage = Math.min(
    10000,
    Math.max(1, Number.parseInt(page, 10) || 1),
  );
  const limit = 20;
  const [orders, total, groups] = await Promise.all([
    Order.find(filter)
      .select("orderCode customer.name total status createdAt +operation")
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
    Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          value: { $sum: "$total" },
          collected: { $sum: { $ifNull: ["$operation.cod.amount", 0] } },
          reconciled: {
            $sum: {
              $cond: [
                { $eq: ["$operation.cod.state", "RECONCILED"] },
                "$operation.cod.amount",
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);
  const stats = { total: 0, value: 0, collected: 0, reconciled: 0, counts: {} };
  for (const row of groups) {
    stats.total += row.count;
    stats.value += row.value;
    stats.collected += row.collected;
    stats.reconciled += row.reconciled;
    stats.counts[row._id] = row.count;
  }
  res.json({
    orders: orders.map(({ operation: details, ...row }) => ({
      ...row,
      cod: details?.cod?.state || defaultCod(row),
    })),
    pagination: {
      page: currentPage,
      total,
      totalPages: Math.ceil(total / limit),
    },
    stats,
  });
}

async function findOrder(id) {
  if (!mongoose.isObjectIdOrHexString(id))
    throw fail(404, "Không tìm thấy đơn hàng.");
  const order = await Order.findById(id).select("+operation");
  if (!order) throw fail(404, "Không tìm thấy đơn hàng.");
  return order;
}

async function checkoutPending(order) {
  const id = /^SH-([0-9A-F]{24})$/i.exec(order.orderCode)?.[1];
  return Boolean(
    id &&
    (await Checkout.exists({
      _id: id.toLowerCase(),
      state: { $ne: "completed" },
    })),
  );
}

async function detail(req, res) {
  const order = await findOrder(req.params.id);
  res.json({
    order: serialize(order.toObject()),
    checkoutPending: await checkoutPending(order),
  });
}

function event(actor, type, from, to, note, cod) {
  return {
    type,
    from,
    to,
    note,
    ...(cod && { cod }),
    actor: actor.name,
    actorId: actor.id,
    at: new Date(),
  };
}

function inspectionFor(order, action, input) {
  if (action === "cancel")
    return order.items.map((item) => ({
      received: item.quantity,
      sellable: item.quantity,
    }));
  if (!Array.isArray(input) || input.length !== order.items.length)
    throw fail(400, "Cần kiểm đếm từng dòng hàng.");
  return input.map((line, index) => {
    const { received, sellable } = line || {};
    if (
      !Number.isSafeInteger(received) ||
      !Number.isSafeInteger(sellable) ||
      sellable < 0 ||
      received < sellable ||
      received > order.items[index].quantity
    ) {
      throw fail(400, "Số lượng nhận lại hoặc bán được không hợp lệ.");
    }
    return { received, sellable };
  });
}

function restockQuantities(order, inspection) {
  const quantities = new Map();
  for (const [index, { sellable }] of inspection.entries()) {
    if (!sellable) continue;
    const productId = String(order.items[index].product);
    quantities.set(productId, (quantities.get(productId) || 0) + sellable);
  }
  return quantities;
}

async function finishRestock(order) {
  const current = operation(order);
  const pending = current.pending;
  if (!pending) throw conflict();
  const marker = `checkoutMarks.return_${order._id}`;
  for (const [id, quantity] of restockQuantities(order, pending.inspection)) {
    const updated = await Product.updateOne(
      { _id: id, [marker]: { $exists: false } },
      { $inc: { stock: quantity }, $set: { [marker]: "restocked" } },
    );
    if (
      !updated.matchedCount &&
      !(await Product.exists({ _id: id, [marker]: "restocked" }))
    ) {
      throw conflict("Sản phẩm cần hoàn tồn đã bị xóa. Đơn vẫn chờ xử lý.");
    }
  }
  const cod = codOf(order);
  const history = [...(current.history || []), pending.event];
  if (cod.state === "UNPAID")
    history.push({
      ...pending.event,
      type: "cod",
      from: "UNPAID",
      to: "NOT_DUE",
    });
  order.status = pending.status;
  order.operation = {
    ...current,
    pending: null,
    inspection: pending.inspection,
    history,
    cod: cod.state === "UNPAID" ? { state: "NOT_DUE" } : cod,
  };
  await order.save();
}

async function update(req, res) {
  const actor = req.user;
  const {
    action,
    note = "",
    amount,
    reference,
    inspection,
    available,
    version,
  } = req.body || {};
  if (typeof note !== "string" || note.length > 500)
    throw fail(400, "Ghi chú tối đa 500 ký tự.");
  const reason = note.trim();
  const order = await findOrder(req.params.id);
  if (version !== (order.__v ?? 0))
    throw conflict("Đơn vừa thay đổi. Hãy tải lại và kiểm tra.");
  if (await checkoutPending(order))
    throw conflict("Checkout đang tất toán. Vui lòng thử lại sau.");
  const current = operation(order);
  if (current.pending) {
    if (action !== "retry")
      throw conflict("Đơn đang chờ hoàn tồn. Hãy tiếp tục thao tác đang dở.");
    await finishRestock(order);
    return res.json({ order: serialize(order.toObject()) });
  }

  const previousStatus = order.status;
  let status = previousStatus;
  let attempts = current.attempts || (status === "SHIPPING" ? 1 : 0);
  let cod = codOf(order);
  let audit;
  const isAdmin = actor.role === "admin";

  if (nextAction[status] === action && typeof action === "string") {
    status = nextStatus[action];
    if (action === "ship") attempts = 1;
  } else if (action === "delivered" && status === "SHIPPING") {
    status = "DELIVERED";
  } else if (action === "failed" && status === "SHIPPING" && reason) {
    status = attempts >= 3 ? "RETURN_PENDING" : "DELIVERY_FAILED";
  } else if (
    action === "redeliver" &&
    status === "DELIVERY_FAILED" &&
    attempts < 3
  ) {
    status = "SHIPPING";
    attempts += 1;
  } else if (
    action === "recall" &&
    status === "DELIVERY_FAILED" &&
    isAdmin &&
    reason
  ) {
    status = "RETURN_PENDING";
  } else if (
    (action === "cancel" &&
      reason &&
      available === true &&
      (canCancel.includes(status) || (isAdmin && status === "PROCESSING"))) ||
    (action === "receive" && status === "RETURN_PENDING" && reason)
  ) {
    const checked = inspectionFor(order, action, inspection);
    for (const id of restockQuantities(order, checked).keys()) {
      if (!(await Product.exists({ _id: id })))
        throw conflict("Không tìm thấy sản phẩm cần hoàn tồn.");
    }
    const target = action === "cancel" ? "CANCELLED" : "RETURNED";
    order.operation = {
      ...current,
      pending: {
        status: target,
        inspection: checked,
        event: event(actor, "order", status, target, reason),
      },
    };
    await order.save();
    await finishRestock(order);
    return res.json({ order: serialize(order.toObject()) });
  } else if (
    action === "collect" &&
    status === "DELIVERED" &&
    cod.state === "UNPAID"
  ) {
    if (
      !Number.isFinite(amount) ||
      amount < 0 ||
      typeof reference !== "string" ||
      !reference.trim() ||
      reference.length > 160
    )
      throw fail(400, "Cần số tiền thực thu và mã chứng từ hợp lệ.");
    const state = amount === order.total ? "COLLECTED" : "REVIEW";
    audit = event(actor, "cod", cod.state, state, reference.trim(), {
      amount,
      reference: reference.trim(),
    });
    cod = { state, amount, reference: reference.trim() };
  } else if (
    action === "reconcile" &&
    isAdmin &&
    ["COLLECTED", "REVIEW"].includes(cod.state)
  ) {
    if (cod.state === "REVIEW" && !reason)
      throw fail(400, "Cần lý do xác nhận chênh lệch COD.");
    audit = event(actor, "cod", cod.state, "RECONCILED", reason, {
      amount: cod.amount,
      reference: cod.reference,
    });
    cod = { ...cod, state: "RECONCILED" };
  } else if ((action === "reconcile" || action === "recall") && !isAdmin) {
    throw fail(403, "Thao tác dành cho quản trị viên.");
  } else {
    throw conflict();
  }

  order.status = status;
  order.operation = {
    ...current,
    attempts,
    cod,
    history: [
      ...(current.history || []),
      audit || event(actor, "order", previousStatus, status, reason),
    ],
  };
  await order.save();
  return res.json({ order: serialize(order.toObject()) });
}

// Khách hàng tự hủy đơn khi đơn còn "chờ xác nhận".
// Dùng lại đúng quy trình hoàn tồn của nhân viên để tồn kho và lịch sử luôn nhất quán.
async function cancelByCustomer(order, actor, reason) {
  if (await checkoutPending(order))
    throw conflict("Đơn đang được tất toán. Vui lòng thử lại sau ít phút.");
  const current = operation(order);
  if (current.pending || order.status !== "PENDING") {
    throw conflict("Chỉ có thể hủy đơn đang chờ xác nhận.");
  }
  const checked = inspectionFor(order, "cancel");
  for (const id of restockQuantities(order, checked).keys()) {
    if (!(await Product.exists({ _id: id })))
      throw conflict("Không tìm thấy sản phẩm cần hoàn tồn.");
  }
  order.operation = {
    ...current,
    pending: {
      status: "CANCELLED",
      inspection: checked,
      event: event(actor, "order", order.status, "CANCELLED", reason),
    },
  };
  await order.save();
  await finishRestock(order);
}

module.exports = { list, detail, update, cancelByCustomer };
