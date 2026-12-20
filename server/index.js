require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const connectDB = require("./config/db");
const { analyze, parseMax, parseUpload } = require("./utils/analyzer");


const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Public: bina login ke quick analysis (save nahi hota)
app.post("/api/analyze", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "File upload karo." });
    const result = analyze(await parseUpload(req.file), parseMax(req.body));
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/assessments", require("./routes/assessments"));

app.use((req, res) => res.status(404).json({ error: "Route nahi mila." }));

// Central error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `File error: ${err.message} (max 2 MB)` });
  }
  res.status(500).json({ error: "Server error. Dobara try karo." });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server chal raha hai: http://localhost:${PORT}`)))
  .catch((err) => {
    console.error("MongoDB connect nahi hua:", err.message);
    process.exit(1);
  });
