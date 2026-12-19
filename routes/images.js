const router = require("express").Router();
const mongoose = require("mongoose");
const Inventory = require("../models/inventory");

// Public on purpose: <img> tags cannot send a login token, and the listings are browsable anyway.
// GET /api/images/inventory/:id  ->  the photo of that listing
router.get("/inventory/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
  const item = await Inventory.findById(req.params.id).select("+image");
  if (!item?.image?.data) return res.status(404).end();
  res.set({
    "Content-Type": item.image.contentType,
    "Cache-Control": "public, max-age=604800",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
  });
  res.send(item.image.data);
});

module.exports = router;
