const express = require("express");
const router = express.Router();

const {
  listReviews,
  getMyReview,
  saveMyReview,
  deleteReview,
} = require("../controllers/reviewController");
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const rateLimit = require("../middleware/rateLimit");

const writeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  key: (req) => `review|${req.user?.id}`,
  message: "Bạn gửi đánh giá quá nhiều lần.",
});

// Công khai
router.get("/product/:productId", listReviews);

// Khách hàng
router.get(
  "/product/:productId/mine",
  authenticate,
  authorize("customer"),
  getMyReview,
);
router.put(
  "/product/:productId",
  authenticate,
  authorize("customer"),
  writeLimiter,
  saveMyReview,
);

// Chủ đánh giá (customer) hoặc admin
router.delete(
  "/:id",
  authenticate,
  authorize("customer", "admin"),
  deleteReview,
);

module.exports = router;
