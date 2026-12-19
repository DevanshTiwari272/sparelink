const router = require("express").Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/user");
const requireAuth = require("../middleware/auth");

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  businessName: u.businessName,
  address: u.address,
  location: u.location,
});
const sign = (u) =>
  jwt.sign({ sub: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: "1d" });

router.post("/signup", limiter, async (req, res) => {
  const { name, email, phone, password, role, businessName, address, latitude, longitude, openingHours } =
    req.body ?? {};

  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72)
    return res.status(400).json({ error: "Password must be 8 to 72 characters" });
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email.trim()))
    return res.status(400).json({ error: "Enter a valid email" });

  const data = { name, email, phone, role };
  if (role === "factory" || role === "retailer") {
    Object.assign(data, { businessName, address, openingHours });
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180)
        return res.status(400).json({ error: "Invalid location" });
      data.location = { type: "Point", coordinates: [longitude, latitude] };
    }
  }
  data.password = await bcrypt.hash(password, 12);

  const user = await User.create(data);
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

router.post("/login", limiter, async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string")
    return res.status(400).json({ error: "Email and password are required" });

  // the login box accepts an email or a mobile number
  const id = email.trim().toLowerCase();
  const user = await User.findOne(id.includes("@") ? { email: id } : { phone: id }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ error: "Invalid email/mobile or password" });

  res.json({ token: sign(user), user: publicUser(user) });
});

router.get("/me", requireAuth(), async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ user: publicUser(user) });
});

module.exports = router;
