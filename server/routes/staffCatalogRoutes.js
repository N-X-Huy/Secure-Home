const router = require("express").Router();
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const catalog = require("../controllers/staffCatalogController");

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    res.status(error.status || 500).json({
      message: error.status ? error.message : "Không thể xử lý yêu cầu quản lý.",
    });
  }
};

router.use(authenticate, authorize("admin", "employee"));
router.get("/options", handle(catalog.options));
router.delete("/options/:kind/:id", authorize("admin"), handle(catalog.deleteArchivedOption));
router.get("/products", handle(catalog.list));
router.get("/products/:id", handle(catalog.detail));
router.post("/products/:id/visibility", handle(catalog.requestHide));
router.patch("/products/:id/visibility", authorize("admin"), handle(catalog.setVisibility));
router.post("/products/:id/inventory", handle(catalog.requestInventory));
router.patch("/products/:id/inventory/:requestId", authorize("admin"), handle(catalog.decideInventory));

module.exports = router;
