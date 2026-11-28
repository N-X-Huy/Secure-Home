const router = require("express").Router();
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const controller = require("../controllers/staffOrderController");

const handle = (operation) => async (req, res) => {
  try {
    await operation(req, res);
  } catch (error) {
    if (error.name === "VersionError") return res.status(409).json({ message: "Đơn vừa thay đổi. Hãy tải lại và kiểm tra." });
    return res.status(error.status || 500).json({
      message: error.status ? error.message : "Không thể xử lý đơn. Hãy tải lại để kiểm tra trạng thái.",
    });
  }
};

router.use(authenticate, authorize("employee", "admin"));
router.get("/", handle(controller.list));
router.get("/:id", handle(controller.detail));
router.patch("/:id", handle(controller.update));

module.exports = router;
