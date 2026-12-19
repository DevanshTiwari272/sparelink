const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    retailerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true },
  },
  { timestamps: true }
);

// one review per user per retailer
reviewSchema.index({ reviewerId: 1, retailerId: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);