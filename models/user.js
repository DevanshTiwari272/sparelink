const mongoose = require("mongoose");

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], required: true },
    coordinates: { type: [Number], required: true }, // [longitude, latitude]
  },
  { _id: false }
);

function isBusiness() {
  return this.role === "factory" || this.role === "retailer";
}

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: ["factory", "retailer", "individual"] },
    businessName: { type: String, required: isBusiness },
    address: { type: String, required: isBusiness },
    location: { type: pointSchema, required: isBusiness },
    openingHours: String,
  },
  { timestamps: true }
);

userSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("User", userSchema);