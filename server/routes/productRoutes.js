const express = require("express");
const router = express.Router();

const {
  createProduct,
  getProducts,
  getProductById,
  getProductBySlug,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getNewProducts,
  getOnSaleProducts,
  getRelatedProducts,
} = require("../controllers/productController");
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

// Public routes
router.get("/", getProducts);
router.get("/featured", getFeaturedProducts);
router.get("/new", getNewProducts);
router.get("/on-sale", getOnSaleProducts);
router.get("/related", getRelatedProducts);
router.get("/:id", getProductById);
router.get("/slug/:slug", getProductBySlug);

// Protected routes - require authentication and admin/employee role
router.post("/", authenticate, authorize("admin", "employee"), createProduct);
router.put("/:id", authenticate, authorize("admin", "employee"), updateProduct);
router.delete("/:id", authenticate, authorize("admin"), deleteProduct);

module.exports = router;
