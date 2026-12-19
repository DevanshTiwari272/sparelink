const mongoose = require("mongoose");

const stockMovementSchema = new mongoose.Schema({
  retailerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  inventoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Inventory", required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  type: { type: String, enum: ["sale"], default: "sale" },
  quantity: { type: Number, required: true, min: 1 },
  occurredAt: { type: Date, default: Date.now, index: true },
}, { timestamps: true });

stockMovementSchema.index({ retailerId: 1, occurredAt: 1 });
module.exports = mongoose.model("StockMovement", stockMovementSchema);
