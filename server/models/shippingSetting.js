const mongoose = require("mongoose");

module.exports = mongoose.model("ShippingSetting", new mongoose.Schema({
  _id: String,
  fee: { type: Number, required: true, min: 0 },
}));
