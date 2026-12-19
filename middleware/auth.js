const jwt = require("jsonwebtoken");

// requireAuth() = any logged-in user, requireAuth("retailer") = retailers only
module.exports = (...roles) => (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return res.status(401).json({ error: "Please log in" });
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    req.user = { id: data.sub, role: data.role };
  } catch {
    return res.status(401).json({ error: "Session expired, log in again" });
  }
  if (roles.length && !roles.includes(req.user.role))
    return res.status(403).json({ error: "Your account type cannot do this" });
  next();
};
