const mongoose = require("mongoose");
const Order = require("../models/order");
const service = require("../services/checkoutService");
const { cancelByCustomer } = require("./staffOrderController");

const validKey = (value) =>
  typeof value === "string" && /^[a-zA-Z0-9-]{20,80}$/.test(value);
const fail = (res, error) =>
  res.status(error.statusCode || 500).json({
    message: error.statusCode
      ? error.message
      : "Không thể xử lý yêu cầu. Vui lòng thử lại.",
  });

async function quote(req, res) {
  try {
    const { quote, items, subtotal, shippingFee, total } =
      await service.getQuote(req.user.id);
    res.json({ quote, items, subtotal, shippingFee, total });
  } catch (error) {
    fail(res, error);
  }
}

async function checkout(req, res) {
  const { name, phone, address, note = "", key, quote } = req.body || {};
  if (
    !validKey(key) ||
    typeof quote !== "string" ||
    !/^[a-f0-9]{64}$/.test(quote) ||
    ![name, phone, address].every(
      (value) => typeof value === "string" && value.trim(),
    ) ||
    typeof note !== "string" ||
    !/^[0-9+()\-\s]{8,20}$/.test(phone.trim()) ||
    name.trim().length > 100 ||
    address.trim().length > 500 ||
    note.length > 1000
  ) {
    return res
      .status(400)
      .json({ message: "Thông tin đặt hàng không hợp lệ." });
  }
  try {
    const record = await service.startCheckout(req.user.id, key, quote, {
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      note: note.trim(),
    });
    try {
      await service.processCheckout(record);
    } catch {
      // The durable record lets a later retry or recovery worker finish.
    }
    const result = await service.checkoutStatus(req.user.id, key);
    return res.status(result.state === "pending" ? 202 : 200).json(result);
  } catch (error) {
    return fail(res, error);
  }
}

async function status(req, res) {
  if (!validKey(req.params.key)) return res.sendStatus(404);
  const result = await service.checkoutStatus(req.user.id, req.params.key);
  if (!result)
    return res.status(404).json({ message: "Chưa tìm thấy yêu cầu đặt hàng." });
  return res.json(result);
}

async function getMyOrders(req, res) {
  const orders = await Order.find({ user: req.user.id }).sort({
    createdAt: -1,
  });
  return res.json({ orders });
}

// Dữ liệu đơn trả về cho khách: chỉ lộ các mốc chuyển trạng thái, không lộ ghi chú nội bộ,
// tên nhân viên hay thông tin đối soát COD trong `operation`.
function presentOrder(order) {
  const { operation, ...data } = order;
  return {
    ...data,
    timeline: (operation?.history || [])
      .filter((entry) => entry.type === "order")
      .map(({ from, to, at }) => ({ from, to, at })),
    canCancel: order.status === "PENDING" && !operation?.pending,
  };
}

async function getMyOrder(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
  }
  const order = await Order.findOne({ _id: req.params.id, user: req.user.id })
    .select("+operation")
    .lean();
  if (!order)
    return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
  return res.json({ order: presentOrder(order) });
}

async function cancelMyOrder(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
  }
  const reason = req.body?.reason ?? "";
  if (typeof reason !== "string" || reason.trim().length > 300) {
    return res.status(400).json({ message: "Lý do hủy tối đa 300 ký tự." });
  }
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).select("+operation");
    if (!order)
      return res.status(404).json({ message: "Không tìm thấy đơn hàng." });
    await cancelByCustomer(
      order,
      req.user,
      reason.trim()
        ? `Khách hàng hủy: ${reason.trim()}`
        : "Khách hàng tự hủy đơn.",
    );
    return res.json({
      message: "Đã hủy đơn hàng.",
      order: presentOrder(order.toObject()),
    });
  } catch (error) {
    if (error.name === "VersionError") {
      return res
        .status(409)
        .json({ message: "Đơn vừa thay đổi. Vui lòng tải lại và kiểm tra." });
    }
    const code = error.status || error.statusCode;
    return res.status(code || 500).json({
      message: code ? error.message : "Không thể hủy đơn. Vui lòng thử lại.",
    });
  }
}

module.exports = {
  checkout,
  quote,
  status,
  getMyOrders,
  getMyOrder,
  cancelMyOrder,
};
