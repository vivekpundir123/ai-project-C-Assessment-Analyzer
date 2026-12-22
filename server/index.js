require("dotenv").config();

// Local test fix (commit mat karna): ISP DNS SRV lookup block karta hai
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const connectDB = require("./config/db");
const { analyze, parseMax, parseUpload } = require("./utils/analyzer");

const app = express();

// Allowed frontend URLs (comma separated in CLIENT_URL), localhost is always allowed
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // no origin = same-origin request or tools like curl/Postman
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /^http:\/\/localhost:\d+$/.test(origin)
      ) {
        return cb(null, true);
      }
      console.warn(`CORS blocked origin: ${origin} | allowed: ${allowedOrigins.join(", ") || "(none)"}`);
      return cb(null, false);
    },
  })
);
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Public: quick analysis without login (not saved)
app.post("/api/analyze", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Please upload a file." });
    const result = analyze(await parseUpload(req.file), parseMax(req.body));
    res.json(result);
  } catch (err) {
    if (err.status === 400) return res.status(400).json({ error: err.message });
    next(err);
  }
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/assessments", require("./routes/assessments"));
app.use("/api/questions", require("./routes/questions"));

app.use((req, res) => res.status(404).json({ error: "Route not found." }));

// Central error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `File error: ${err.message} (max 2 MB)` });
  }
  res.status(500).json({ error: "Server error. Please try again." });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });