const express = require("express");
const router = express.Router();

const {
  createBrand,
  getBrands,
  getBrandById,
  getBrandBySlug,
  updateBrand,
  deleteBrand,
} = require("../controllers/brandController");
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

// Public routes
router.get("/", getBrands);
router.get("/:id", getBrandById);
router.get("/slug/:slug", getBrandBySlug);

// Protected routes - require authentication and admin/employee role
router.post("/", authenticate, authorize("admin"), createBrand);
router.put("/:id", authenticate, authorize("admin"), updateBrand);
router.delete("/:id", authenticate, authorize("admin"), deleteBrand);

module.exports = router;
