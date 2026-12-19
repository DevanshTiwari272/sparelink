const multer = require("multer");

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 3;

// the photo is kept in memory just long enough to be saved into MongoDB
const inventoryImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (TYPES.includes(file.mimetype)) return cb(null, true);
    const err = new Error("Photo must be a JPG, PNG or WebP image");
    err.status = 400;
    cb(err);
  },
}).single("image");

// shape stored on the listing, plus the address the browser loads it from
const toImage = (file) => ({ data: file.buffer, contentType: file.mimetype });
const imageUrlFor = (id) => `/api/images/inventory/${id}?v=${Date.now()}`; // ?v= refreshes the browser cache on change

module.exports = { inventoryImage, toImage, imageUrlFor, MAX_MB };
