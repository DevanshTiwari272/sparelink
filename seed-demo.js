// Creates the two demo accounts used by the "Demo Buyer" / "Demo Retailer" buttons
// on the sign-in screen, plus a few sample listings. Safe to run more than once.
//   npm run seed
require("dotenv").config();
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const User = require("./models/user");
const Product = require("./models/products");
const Inventory = require("./models/inventory");

const PASSWORD = "Demo@12345";
const HOUR = 60 * 60 * 1000;

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const password = await bcrypt.hash(PASSWORD, 12);

  const upsertUser = async (match, data) =>
    User.findOneAndUpdate(match, { ...data, password }, { upsert: true, new: true, setDefaultsOnInsert: true });

  await upsertUser(
    { email: "demo.buyer@dheelepurze.in" },
    { name: "Demo Buyer", email: "demo.buyer@dheelepurze.in", phone: "9000000001", role: "factory",
      businessName: "Demo Works Pvt Ltd", address: "MIDC Hingna, Nagpur",
      location: { type: "Point", coordinates: [78.9916, 21.1052] }, openingHours: "9:00 AM – 6:00 PM" }
  );

  const shops = [
    { email: "demo.retailer@dheelepurze.in", phone: "9000000002", name: "Demo Retailer",
      businessName: "Vidarbha Bearings & Drives", address: "Hingna Road, Nagpur", coords: [78.9955, 21.1109], hours: "9:00 AM – 7:00 PM" },
    { email: "demo.hardware@dheelepurze.in", phone: "9000000003", name: "Central Hardware",
      businessName: "Central Hardware Syndicate", address: "Central Avenue, Nagpur", coords: [79.1013, 21.1458], hours: "10:00 AM – 8:00 PM" },
  ];
  const retailers = [];
  for (const s of shops) {
    retailers.push(await upsertUser({ email: s.email }, {
      name: s.name, email: s.email, phone: s.phone, role: "retailer", businessName: s.businessName,
      address: s.address, location: { type: "Point", coordinates: s.coords }, openingHours: s.hours,
    }));
  }

  const products = [
    { code: "SKF-6205-2Z", name: "SKF Deep Groove Ball Bearing 6205-2Z", category: "bearing", size: "25x52x15 mm", aliases: ["6205", "6205 bearing"] },
    { code: "FAG-22210-E1", name: "FAG Spherical Roller Bearing 22210-E1", category: "bearing", size: "50x90x23 mm", aliases: ["22210", "spherical bearing"] },
    { code: "DIN933-M8-40", name: "M8x40 Hex Bolt High-Tensile SS304 (100 pcs)", category: "bolt", size: "M8", lengthMm: 40, aliases: ["m8 bolt", "hex bolt"] },
    { code: "SPA-1250", name: "SPA 1250 V-Belt", category: "belt", size: "SPA", lengthMm: 1250, aliases: ["v-belt", "v belt"] },
  ];
  const saved = {};
  for (const p of products) saved[p.code] = await Product.findOneAndUpdate({ code: p.code }, p, { upsert: true, new: true });

  const listings = [
    [0, "SKF-6205-2Z", 48, 340, 18], [0, "FAG-22210-E1", 7, 2790, 35], [1, "DIN933-M8-40", 36, 540, 28],
    [1, "SKF-6205-2Z", 12, 360, 300], [0, "SPA-1250", 20, 410, 90],
  ];
  for (const [shopIdx, code, qty, price, minutesAgo] of listings) {
    const r = retailers[shopIdx];
    const at = new Date(Date.now() - minutesAgo * 60 * 1000);
    await Inventory.findOneAndUpdate(
      { retailerId: r._id, productId: saved[code]._id, condition: "new" },
      { retailerId: r._id, productId: saved[code]._id, itemCode: `${code}-${shopIdx + 1}`, condition: "new",
        price, listedQuantity: qty, confirmedQuantity: qty, lastConfirmedAt: at, isActive: true },
      { upsert: true, new: true }
    );
  }
  console.log("Demo data ready.\n  Buyer:    demo.buyer@dheelepurze.in\n  Retailer: demo.retailer@dheelepurze.in\n  Password: " + PASSWORD);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
