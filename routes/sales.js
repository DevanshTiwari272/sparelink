const router = require("express").Router();
const Inventory = require("../models/inventory");
const StockMovement = require("../models/stockMovement");
const requireAuth = require("../middleware/auth");

router.use(requireAuth("retailer"));

// Record a manually confirmed sale and reduce the retailer's available stock.
router.post("/", async (req, res) => {
  const { inventoryId, quantity, occurredAt } = req.body || {};
  const qty = Number(quantity);
  if (!inventoryId || !Number.isInteger(qty) || qty < 1)
    return res.status(400).json({ error: "Choose an item and enter a sale quantity of at least 1." });

  const item = await Inventory.findOne({ _id: inventoryId, retailerId: req.user.id });
  if (!item) return res.status(404).json({ error: "Inventory item not found." });
  if (qty > item.listedQuantity)
    return res.status(400).json({ error: `Only ${item.listedQuantity} units are currently listed.` });

  const date = occurredAt ? new Date(occurredAt) : new Date();
  if (Number.isNaN(date.getTime())) return res.status(400).json({ error: "Invalid sale date." });

  item.listedQuantity -= qty;
  item.confirmedQuantity = item.listedQuantity;
  item.lastConfirmedAt = new Date();
  await item.save();
  const movement = await StockMovement.create({
    retailerId: req.user.id, inventoryId: item._id, productId: item.productId,
    quantity: qty, occurredAt: date,
  });
  res.status(201).json({ sale: movement, remainingQuantity: item.listedQuantity });
});

router.get("/summary", async (req, res) => {
  const now = new Date();
  const year = Number(req.query.year || now.getFullYear());
  const month = Number(req.query.month || now.getMonth() + 1);
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12)
    return res.status(400).json({ error: "Choose a valid month and year." });

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const rows = await StockMovement.aggregate([
    { $match: { retailerId: require("mongoose").Types.ObjectId.createFromHexString(req.user.id), type: "sale", occurredAt: { $gte: start, $lt: end } } },
    { $group: { _id: "$productId", unitsSold: { $sum: "$quantity" }, saleCount: { $sum: 1 } } },
    { $sort: { unitsSold: -1 } },
  ]);
  const ids = rows.map(r => r._id);
  const products = await require("../models/products").find({ _id: { $in: ids } }).select("name code category");
  const byId = new Map(products.map(p => [String(p._id), p]));
  const items = rows.map(r => ({
    product: byId.get(String(r._id))?.name || "Deleted product",
    code: byId.get(String(r._id))?.code || "",
    category: byId.get(String(r._id))?.category || "",
    unitsSold: r.unitsSold,
    saleCount: r.saleCount,
  }));
  res.json({
    year, month,
    totalUnitsSold: items.reduce((sum, x) => sum + x.unitsSold, 0),
    distinctProductsSold: items.length,
    topSeller: items[0] || null,
    items,
  });
});

module.exports = router;
