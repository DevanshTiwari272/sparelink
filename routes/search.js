const router = require("express").Router();
const Product = require("../models/products");
const Inventory = require("../models/inventory");
const requireAuth = require("../middleware/auth");
const { freshness } = require("../utils/freshness");
const { distanceKm } = require("../utils/distance");

// GET /api/search?q=m8&category=bolt,nut&lat=21.14&lng=79.08
// Finds live listings for matching products and sorts them nearest first.
// browsing is for users and factories; retailers only work with their own items
router.get("/", requireAuth("individual", "factory"), async (req, res) => {
  const { q, category } = req.query;
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const hasLocation =
    req.query.lat !== undefined && req.query.lng !== undefined &&
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  const filter = {};
  if (category) filter.category = { $in: String(category).split(",") };
  if (q) {
    const safe = String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(safe, "i");
    filter.$or = [{ name: match }, { code: match }, { aliases: match }];
  }
  const products = await Product.find(filter).select("_id");

  const items = await Inventory.find({
    productId: { $in: products.map((p) => p._id) },
    isActive: true,
  })
    .populate("productId", "code name category size lengthMm aliases")
    .populate("retailerId", "businessName phone address location openingHours");

  const results = items
    .filter((item) => item.productId && item.retailerId)
    .map((item) => ({
      ...item.toObject(),
      ...freshness(item.lastConfirmedAt),
      distanceKm: hasLocation ? distanceKm([lng, lat], item.retailerId.location?.coordinates) : null,
    }))
    // nearest first; shops without a location, or no location given, go by freshest stock
    .sort(
      (a, b) =>
        (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity) ||
        new Date(b.lastConfirmedAt) - new Date(a.lastConfirmedAt)
    );

  res.json({ results, closestId: results[0]?.distanceKm != null ? results[0]._id : null });
});

module.exports = router;
