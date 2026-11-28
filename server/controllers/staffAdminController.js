const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/user");

const fields = "name email isActive createdAt updatedAt";
const fail = (status, message) => Object.assign(new Error(message), { status });
const employeeView = (user) => ({
  _id: user._id, name: user.name, email: user.email,
  isActive: user.isActive !== false, createdAt: user.createdAt, updatedAt: user.updatedAt,
});

function basicInfo({ name, email }) {
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100 ||
      typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw fail(400, "Họ tên hoặc email không hợp lệ.");
  }
  return { name: name.trim(), email: email.trim().toLowerCase() };
}

async function listEmployees(req, res) {
  const page = Math.min(10000, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
  const limit = 20;
  const filter = { role: "employee" };
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const keyword = req.query.search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = ["name", "email"].map((key) => ({ [key]: { $regex: keyword, $options: "i" } }));
  }
  const [users, total] = await Promise.all([
    User.find(filter).select(fields).sort({ name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  res.json({ employees: users.map(employeeView), pagination: { page, total, totalPages: Math.ceil(total / limit) } });
}

async function createEmployee(req, res) {
  const { password } = req.body || {};
  const info = basicInfo(req.body || {});
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw fail(400, "Mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte.");
  }
  const user = await User.create({ ...info, role: "employee", password: await bcrypt.hash(password, 12) });
  res.status(201).json({ employee: employeeView(user) });
}

async function updateEmployee(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) throw fail(404, "Không tìm thấy nhân viên.");
  const original = await User.findOne({ _id: req.params.id, role: "employee" }).select(fields).lean();
  if (!original) throw fail(404, "Không tìm thấy nhân viên.");
  const { name = original.name, email = original.email, isActive } = req.body || {};
  const set = basicInfo({ name, email });
  if (isActive !== undefined && typeof isActive !== "boolean") throw fail(400, "Trạng thái tài khoản không hợp lệ.");

  const previousActive = original.isActive !== false;
  const stateChanged = isActive !== undefined && previousActive !== isActive;
  if (stateChanged) set.isActive = isActive;
  const filter = { _id: original._id, role: "employee", updatedAt: original.updatedAt };
  const user = await User.findOneAndUpdate(filter, {
    $set: set, ...(stateChanged && { $inc: { tokenVersion: 1 } }),
  }, { returnDocument: "after", runValidators: true }).select(fields).lean();
  if (!user) throw fail(409, "Tài khoản vừa thay đổi. Hãy tải lại.");
  res.json({ employee: employeeView(user) });
}

module.exports = { listEmployees, createEmployee, updateEmployee };
