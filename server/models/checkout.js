const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  _id: String,
  user: { type: mongoose.Schema.Types.ObjectId, required: true },
  key: { type: String, required: true },
  cart: { type: mongoose.Schema.Types.ObjectId, required: true },
  version: { type: Number, required: true },
  quote: { type: String, required: true },
  lines: { type: [mongoose.Schema.Types.Mixed], required: true },
  snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  mode: { type: String, enum: ["transaction", "durable"], required: true },
  state: { type: String, default: "pending" },
  reason: String,
}, { timestamps: true });

schema.index({ user: 1, key: 1 }, { unique: true });
schema.index({ state: 1, updatedAt: 1 });

module.exports = mongoose.model("Checkout", schema);
