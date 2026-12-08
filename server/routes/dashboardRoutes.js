const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

router.use(authenticate);

// API khu vực khách hàng
router.get("/customer", authorize("customer"), (req, res) => {
  res.json({
    message: "Bạn đang truy cập khu vực khách hàng.",
    user: req.user,
  });
});

// API khu vực nhân viên
router.get("/employee", authorize("employee"), (req, res) => {
  res.json({
    message: "Bạn đang truy cập khu vực nhân viên.",
    user: req.user,
  });
});

// API khu vực quản trị viên
router.get("/admin", authorize("admin"), (req, res) => {
  res.json({
    message: "Bạn đang truy cập khu vực quản trị.",
    user: req.user,
  });
});

module.exports = router;
