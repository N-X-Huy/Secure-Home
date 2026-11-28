const router = require("express").Router();
const authenticate = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const ShippingSetting = require("../models/shippingSetting");

router.get("/cod", async (_req, res) => {
  const setting = await ShippingSetting.findById("cod").lean();
  res.json({ fee: setting?.fee ?? 0 });
});

router.put("/cod", authenticate, authorize("admin"), async (req, res) => {
  const fee = req.body?.fee;
  if (!Number.isSafeInteger(fee) || fee < 0) {
    return res.status(400).json({ message: "Phí giao hàng phải là số nguyên không âm." });
  }
  await ShippingSetting.updateOne({ _id: "cod" }, { $set: { fee } }, { upsert: true });
  res.json({ fee });
});

module.exports = router;
