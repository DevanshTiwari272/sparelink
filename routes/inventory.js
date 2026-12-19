const router = require("express").Router();
const Inventory = require("../models/inventory");
const Product = require("../models/products");
const requireAuth = require("../middleware/auth");
const { inventoryImage, toImage, imageUrlFor } = require("../middleware/upload");
const { freshness, reminder } = require("../utils/freshness");

// retailers only; every query below is limited to the logged-in retailer
router.use(requireAuth("retailer"));

const FIELDS = ["itemCode", "condition", "price", "listedQuantity"];
const pick = (body = {}) =>
  Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// never send the raw image bytes in JSON; the browser loads the photo from imageUrl
const view = (item) => ({
  ...(({ image, ...rest }) => rest)(item.toObject()),
  ...freshness(item.lastConfirmedAt),
  reminder: reminder(item.lastConfirmedAt),
});

const findOwn = (req) =>
  Inventory.findOne({ _id: req.params.id, retailerId: req.user.id });

// the form is sent as multipart so a photo can ride along (it is saved into the database)
const withImage = (handler) => (req, res, next) =>
  inventoryImage(req, res, (err) => {
    if (err) return next(err);
    Promise.resolve(handler(req, res)).catch(next);
  });

router.get("/", async (req, res) => {
  const items = await Inventory.find({ retailerId: req.user.id })
    .populate("productId", "code name category size lengthMm")
    .sort({ lastConfirmedAt: 1 });
  res.json(items.map(view));
});

router.post("/", withImage(async (req, res) => {
  const { productId } = req.body ?? {};
  if (!(await Product.exists({ _id: productId })))
    return res.status(404).json({ error: "Product not found" });

  const data = pick(req.body);
  const item = new Inventory({
    ...data,
    productId,
    retailerId: req.user.id,
    confirmedQuantity: data.listedQuantity,
  });
  if (req.file) {
    item.image = toImage(req.file);
    item.imageUrl = imageUrlFor(item._id);
  }
  await item.save();
  res.status(201).json(view(item));
}));

router.patch("/:id", withImage(async (req, res) => {
  const item = await findOwn(req);
  if (!item) return res.status(404).json({ error: "Listing not found" });
  const data = pick(req.body);
  item.set(data);
  // changing the quantity counts as confirming the stock
  if (data.listedQuantity !== undefined) {
    item.confirmedQuantity = item.listedQuantity;
    item.lastConfirmedAt = new Date();
  }

  // a new photo replaces the old one; removeImage=true clears it
  if (req.file) {
    item.image = toImage(req.file);
    item.imageUrl = imageUrlFor(item._id);
  } else if (String(req.body?.removeImage) === "true") {
    item.image = undefined;
    item.imageUrl = undefined;
  }

  await item.save();
  res.json(view(item));
}));

// "Still in stock" button
router.post("/:id/renew", async (req, res) => {
  const item = await findOwn(req);
  if (!item) return res.status(404).json({ error: "Listing not found" });
  const { price, listedQuantity } = pick(req.body);
  if (price !== undefined) item.price = price;
  if (listedQuantity !== undefined) item.listedQuantity = listedQuantity;
  item.confirmedQuantity = item.listedQuantity;
  item.lastConfirmedAt = new Date();
  await item.save();
  res.json(view(item));
});

router.delete("/:id", async (req, res) => {
  const item = await Inventory.findOneAndDelete({ _id: req.params.id, retailerId: req.user.id });
  if (!item) return res.status(404).json({ error: "Listing not found" });
  res.json({ message: "Deleted" });
});

module.exports = router;
