const router = require("express").Router();
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const staff = require("../controllers/staffAdminController");
const report = require("../controllers/staffReportController");

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Email đã được sử dụng." });
    const status = error.status || (error.name === "ValidationError" ? 400 : 500);
    res.status(status).json({ message: status === 500 ? "Không thể xử lý yêu cầu." : error.message });
  }
};

router.use(authenticate, authorize("admin"));
router.get("/reports", handle(report.getReport));
router.get("/employees", handle(staff.listEmployees));
router.post("/employees", handle(staff.createEmployee));
router.patch("/employees/:id", handle(staff.updateEmployee));

module.exports = router;
