// Tạo tài khoản Admin đầu tiên (chỉ chạy thủ công, không chạy cùng server).
//
// Cách dùng (PowerShell):
//   $env:ADMIN_EMAIL="admin@securehome.vn"; $env:ADMIN_PASSWORD="MatKhauManh123"; npm run seed:admin
// Cách dùng (bash):
//   ADMIN_EMAIL=admin@securehome.vn ADMIN_PASSWORD=MatKhauManh123 npm run seed:admin
//
// Biến tùy chọn: ADMIN_NAME (mặc định "Quản trị viên").
// Nếu email đã tồn tại, script không thay đổi gì.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/user");

async function main() {
  const email = String(process.env.ADMIN_EMAIL || "")
    .trim()
    .toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");
  const name = String(process.env.ADMIN_NAME || "Quản trị viên").trim();

  if (!process.env.MONGODB_URI)
    throw new Error("Thiếu MONGODB_URI trong server/.env.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("ADMIN_EMAIL không hợp lệ.");
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD cần ít nhất 8 ký tự và tối đa 72 byte.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  if (await User.exists({ email })) {
    console.log(`Tài khoản ${email} đã tồn tại. Không có gì thay đổi.`);
    return;
  }
  await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    role: "admin",
  });
  console.log(`Đã tạo tài khoản Admin: ${email}`);
}

main()
  .catch((error) => {
    console.error("Không thể tạo Admin:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
