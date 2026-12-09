const express = require("express");
const router = express.Router();

const {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword,
} = require("../controllers/authController");
// Import middleware để xác thực JWT
const authenticate = require("../middleware/authMiddleware");
const rateLimit = require("../middleware/rateLimit");

// Chống dò mật khẩu / tạo tài khoản hàng loạt.
// Đăng nhập: chỉ tính lần thất bại, theo từng cặp IP + email.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  countOnlyFailures: true,
  key: (req) =>
    `${req.ip}|${typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : ""}`,
  message: "Bạn đăng nhập sai quá nhiều lần.",
});
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  message: "Bạn đã đăng ký quá nhiều tài khoản.",
});
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  countOnlyFailures: true,
  key: (req) => `password|${req.user?.id}`,
  message: "Bạn đổi mật khẩu sai quá nhiều lần.",
});

// API công khai
router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, login);

// API yêu cầu xác thực JWT
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, getProfile);
router.patch("/me", authenticate, updateProfile);
router.patch("/me/password", authenticate, passwordLimiter, changePassword);

module.exports = router;
