const router = require("express").Router();
const multer = require("multer");
const requireAuth = require("../middleware/auth");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    const err = new Error("Upload a JPG, PNG, or WebP photo.");
    err.status = 400;
    cb(err);
  },
});

router.post("/extract", requireAuth("retailer"), upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose a stock-list photo first." });
  const base = process.env.OCR_SERVICE_URL || "http://127.0.0.1:8000";
  const key = process.env.OCR_INTERNAL_KEY || "";
  if (!key) return res.status(503).json({ error: "OCR_INTERNAL_KEY is not configured in backend .env." });

  try {
    const form = new FormData();
    form.append("file", new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || "stock-list.jpg");
    const response = await fetch(`${base}/extract-internal`, {
      method: "POST",
      headers: { "X-OCR-Internal-Key": key },
      body: form,
      signal: AbortSignal.timeout(90000),
    });
    const raw = await response.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch { data = { detail: raw.slice(0, 300) }; }
    if (!response.ok) {
      const detail = typeof data.detail === "string" ? data.detail : "OCR extraction failed.";
      return res.status(response.status).json({ error: detail });
    }
    res.json(data);
  } catch (error) {
    console.error("OCR service error:", error.message);
    res.status(502).json({ error: "Could not reach the OCR service. Check that it is running." });
  }
});

module.exports = router;
