const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: ["bolt", "nut", "screw", "washer", "bearing", "belt"] },
    size: { type: String, required: true },
    lengthMm: Number,
    aliases: [String],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema, "Products");