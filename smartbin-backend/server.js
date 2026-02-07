// server.js (PRO)
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/smartbin";
const JWT_SECRET = process.env.JWT_SECRET || "CHANGE_ME";

mongoose
  .connect(MONGO_URL)
  .then(() => console.log("MongoDB connected ✅"))
  .catch((err) => console.error("MongoDB error:", err));

// ----------------- MODELS -----------------

const UserSchema = new mongoose.Schema({
  email: { type: String, unique: true, index: true, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["admin", "agent"], default: "agent" },
  name: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});
const User = mongoose.model("User", UserSchema);

const BinSchema = new mongoose.Schema({
  binId: { type: String, unique: true, index: true, required: true },
  name: { type: String, default: "" },
  zone: { type: String, default: "" },
  location: {
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    address: { type: String, default: "" },
  },
  thresholds: {
    fullPct: { type: Number, default: 85 },
    offlineMinutes: { type: Number, default: 30 },
  },
  createdAt: { type: Date, default: Date.now },
});
const Bin = mongoose.model("Bin", BinSchema);

const ReadingSchema = new mongoose.Schema({
  binId: { type: String, required: true, index: true },
  fillLevel: { type: Number, required: true }, // 0-100
  distanceInsideCm: { type: Number, required: true },
  distanceOutsideCm: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now, index: true },
});
const Reading = mongoose.model("Reading", ReadingSchema);

const CollectionSchema = new mongoose.Schema({
  binId: { type: String, required: true, index: true },
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  note: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now, index: true },
});
const Collection = mongoose.model("Collection", CollectionSchema);

// ----------------- AUTH MIDDLEWARE -----------------

function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload; // { sub, role, email, name }
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role)
      return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

// ----------------- UTILS -----------------

function binStatusFrom(fillLevel, lastSeen, thresholds) {
  const fullPct = thresholds?.fullPct ?? 85;
  const offlineMin = thresholds?.offlineMinutes ?? 30;

  const now = Date.now();
  const ageMinutes = lastSeen
    ? (now - new Date(lastSeen).getTime()) / 60000
    : Infinity;

  if (ageMinutes > offlineMin) return "OFFLINE";
  if (fillLevel >= fullPct) return "FULL";
  if (fillLevel >= 50) return "MED";
  return "OK";
}

// ----------------- ROUTES -----------------

app.get("/", (req, res) => res.send("SmartBin API PRO ✅"));

// ✅ Setup admin (run once)
// GET /api/setup/create-admin?email=...&password=...
app.get("/api/setup/create-admin", async (req, res) => {
  const { email, password } = req.query;
  if (!email || !password)
    return res.status(400).json({ error: "email & password required" });

  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ error: "User exists" });

  const passwordHash = await bcrypt.hash(String(password), 10);
  const user = await User.create({
    email,
    passwordHash,
    role: "admin",
    name: "Admin",
  });
  res.json({
    ok: true,
    user: { id: user._id, email: user.email, role: user.role },
  });
});

// ✅ Login
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password)
    return res.status(400).json({ error: "Missing email/password" });

  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });

  const token = jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: "7d" },
  );

  res.json({
    token,
    user: { email: user.email, role: user.role, name: user.name },
  });
});

// ✅ Create agent (admin)
app.post("/api/users", authRequired, requireRole("admin"), async (req, res) => {
  const { email, password, role = "agent", name = "" } = req.body || {};
  if (!email || !password)
    return res.status(400).json({ error: "Missing email/password" });
  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ error: "User exists" });
  const passwordHash = await bcrypt.hash(String(password), 10);
  const user = await User.create({ email, passwordHash, role, name });
  res.status(201).json({
    id: user._id,
    email: user.email,
    role: user.role,
    name: user.name,
  });
});

// ✅ CRUD bins
app.get("/api/bins", authRequired, async (req, res) => {
  const bins = await Bin.find().sort({ binId: 1 });

  const lastReadings = await Reading.aggregate([
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$binId", last: { $first: "$$ROOT" } } },
  ]);

  const map = new Map(lastReadings.map((x) => [x._id, x.last]));
  const out = bins.map((b) => {
    const last = map.get(b.binId) || null;
    const status = last
      ? binStatusFrom(last.fillLevel, last.createdAt, b.thresholds)
      : "OFFLINE";
    return { ...b.toObject(), lastReading: last, status };
  });

  res.json(out);
});

app.post("/api/bins", authRequired, requireRole("admin"), async (req, res) => {
  const { binId, name, zone, location, thresholds } = req.body || {};
  if (!binId) return res.status(400).json({ error: "binId required" });
  const exists = await Bin.findOne({ binId });
  if (exists) return res.status(409).json({ error: "Bin exists" });
  const bin = await Bin.create({ binId, name, zone, location, thresholds });
  res.status(201).json(bin);
});

app.put(
  "/api/bins/:binId",
  authRequired,
  requireRole("admin"),
  async (req, res) => {
    const bin = await Bin.findOneAndUpdate(
      { binId: req.params.binId },
      req.body,
      {
        new: true,
      },
    );
    if (!bin) return res.status(404).json({ error: "Not found" });
    res.json(bin);
  },
);

app.delete(
  "/api/bins/:binId",
  authRequired,
  requireRole("admin"),
  async (req, res) => {
    await Bin.deleteOne({ binId: req.params.binId });
    res.json({ ok: true });
  },
);

// ✅ ESP32 posting readings (public)
app.post("/api/readings", async (req, res) => {
  try {
    const { binId, fillLevel, distanceInsideCm, distanceOutsideCm } =
      req.body || {};
    if (
      !binId ||
      fillLevel === undefined ||
      distanceInsideCm === undefined ||
      distanceOutsideCm === undefined
    ) {
      return res.status(400).json({ error: "Missing fields" });
    }

    // auto-create bin if not exists
    const exists = await Bin.findOne({ binId });
    if (!exists) {
      await Bin.create({
        binId,
        name: binId,
        zone: "",
        location: {},
        thresholds: {},
      });
    }

    const doc = await Reading.create({
      binId,
      fillLevel,
      distanceInsideCm,
      distanceOutsideCm,
    });
    return res.status(201).json(doc);
  } catch (e) {
    return res.status(500).json({ error: "Server error", details: e.message });
  }
});

// ✅ NEW: Latest readings (pour ton app web / test navigateur)
// GET /api/readings?limit=50  (public)
app.get("/api/readings", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit || 50), 500);
    const rows = await Reading.find().sort({ createdAt: -1 }).limit(limit);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: "Server error", details: e.message });
  }
});

// ✅ History readings (protected)
// GET /api/readings/history/BIN-001?limit=200
app.get("/api/readings/history/:binId", authRequired, async (req, res) => {
  const limit = Math.min(Number(req.query.limit || 200), 2000);
  const rows = await Reading.find({ binId: req.params.binId })
    .sort({ createdAt: -1 })
    .limit(limit);
  res.json(rows.reverse());
});

// ✅ Mark collected
app.post("/api/collections", authRequired, async (req, res) => {
  const { binId, note = "" } = req.body || {};
  if (!binId) return res.status(400).json({ error: "binId required" });

  const doc = await Collection.create({ binId, agentId: req.user.sub, note });
  res.status(201).json(doc);
});

// ✅ Collections history
app.get("/api/collections/:binId", authRequired, async (req, res) => {
  const rows = await Collection.find({ binId: req.params.binId })
    .populate("agentId", "email name role")
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(rows);
});

// ✅ Stats
app.get("/api/stats", authRequired, async (req, res) => {
  const totalBins = await Bin.countDocuments();
  const latest = await Reading.aggregate([
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$binId", last: { $first: "$$ROOT" } } },
  ]);

  const bins = await Bin.find();
  const binMap = new Map(bins.map((b) => [b.binId, b]));

  let full = 0,
    med = 0,
    ok = 0,
    offline = 0;
  for (const x of latest) {
    const b = binMap.get(x._id);
    const status = b
      ? binStatusFrom(x.last.fillLevel, x.last.createdAt, b.thresholds)
      : "OFFLINE";
    if (status === "FULL") full++;
    else if (status === "MED") med++;
    else if (status === "OK") ok++;
    else offline++;
  }

  res.json({ totalBins, ok, med, full, offline });
});

app.listen(PORT, "0.0.0.0", () =>
  console.log(`Server running on http://0.0.0.0:${PORT} ✅`),
);
