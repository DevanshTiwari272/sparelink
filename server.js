require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.send("SpareLink API is running"));

app.use("/api/images", require("./routes/images"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/search", require("./routes/search"));
app.use("/api/inventory", require("./routes/inventory"));
app.use("/api/ocr", require("./routes/ocr"));
app.use("/api/sales", require("./routes/sales"));

app.use((err, req, res, next) => {
  if (err.name === "MulterError")
    return res.status(400).json({
      error: err.code === "LIMIT_FILE_SIZE" ? "Photo is too large (max 3 MB)" : "Could not read the photo upload",
    });
  if (err.code === 11000)
    return res.status(409).json({ error: `Already in use: ${Object.keys(err.keyPattern || {}).join(", ")}` });
  if (err.name === "ValidationError" || err.name === "CastError" || err.status < 500)
    return res.status(err.status || 400).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.log("Set JWT_SECRET (32+ characters) in .env");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Connected to MongoDB");
   const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
  })
  .catch((err) => console.log("Connection failed:", err.message));