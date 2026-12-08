const express = require("express");
const router = express.Router();

const {
  register,
  login,
  logout,
  getProfile,
} = require("../controllers/authController");
// Import middleware để xác thực JWT
const authenticate = require("../middleware/authMiddleware");

// API công khai
router.post("/register", register);
router.post("/login", login);

// API yêu cầu xác thực JWT
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, getProfile);

module.exports = router;
