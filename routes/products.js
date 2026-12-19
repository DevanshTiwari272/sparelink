const router = require("express").Router();
const Product = require("../models/products");
const Inventory = require("../models/inventory");
const requireAuth = require("../middleware/auth");
const { freshness } = require("../utils/freshness");

// list and search
router.get("/", async (req, res) => {
  const { q, category } = req.query;
  const filter = {};
  if (category) filter.category = String(category);
  if (q) {
    const safe = String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(safe, "i");
    filter.$or = [{ name: match }, { code: match }, { aliases: match }];
  }
  res.json(await Product.find(filter));
});

router.get("/:id", async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: "Not found" });
  res.json(product);
});

// who sells this product, with contact details (any logged-in user)
router.get("/:id/retailers", requireAuth("individual", "factory"), async (req, res) => {
  const items = await Inventory.find({
    productId: req.params.id,
    isActive: true,
  })
    .populate("retailerId", "businessName phone address location openingHours")
    .sort({ lastConfirmedAt: -1 });

  res.json(
    items
      .filter((item) => item.retailerId) // skip listings of deleted accounts
      .map((item) => ({
        retailer: item.retailerId,
        itemCode: item.itemCode,
        condition: item.condition,
        price: item.price,
        quantity: item.listedQuantity,
        ...freshness(item.lastConfirmedAt),
      }))
  );
});

// retailers can add a missing product; editing and deleting is left to the team
router.post("/", requireAuth("retailer"), async (req, res) => {
  const { code, name, category, size, lengthMm, aliases } = req.body ?? {};
  const exists = await Product.findOne({
    category: String(category),
    size: String(size),
    lengthMm: lengthMm ?? null,
  });
  if (exists) return res.status(409).json({ error: "Product already exists", code: exists.code });
  res.status(201).json(await Product.create({ code, name, category, size, lengthMm, aliases }));
});

module.exports = router;
