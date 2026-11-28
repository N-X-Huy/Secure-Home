const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const { checkout, quote, status, getMyOrders, getMyOrder } = require("../controllers/orderController");

const router = express.Router();
router.use(authenticate, authorize("customer"));
router.get("/my", getMyOrders);
router.get("/my/:id", getMyOrder);
router.get("/checkout/quote", quote);
router.get("/checkout/status/:key", status);
router.post("/checkout", checkout);
module.exports = router;
