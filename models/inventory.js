const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
    {
        retailerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        itemCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 }, // retailer's own ID
        condition: { type: String, enum: ["new", "used", "refurbished", "surplus"], default: "new" },
        price: { type: Number, min: 0 },
        listedQuantity: { type: Number, required: true, min: 0 },
        confirmedQuantity: { type: Number, min: 0 },
        lastConfirmedAt: { type: Date, default: Date.now },
        isActive: { type: Boolean, default: true },
        // photo of the item, stored in the database itself (max 3 MB, so well under Mongo's 16 MB limit)
        image: {
            type: new mongoose.Schema({ data: Buffer, contentType: String }, { _id: false }),
            select: false, // not loaded with lists; fetched only by the image route
        },
        imageUrl: { type: String, trim: true, maxlength: 200 }, // where the browser loads it: /api/images/inventory/<id>?v=...
    },
    { timestamps: true }
);

// one listing per retailer + product + condition
inventorySchema.index({ retailerId: 1, productId: 1, condition: 1 }, { unique: true });

// an item ID cannot repeat within one shop
inventorySchema.index({ retailerId: 1, itemCode: 1 }, { unique: true });

module.exports = mongoose.model("Inventory", inventorySchema);