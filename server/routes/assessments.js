const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const Assessment = require("../models/Assessment");
const auth = require("../middleware/auth");
const { analyze, parseMax, parseUpload, SECTIONS } = require("../utils/analyzer");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

router.use(auth);

const checkId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid ID." });
  }
  next();
};

// Upload Excel/CSV, analyze and save
router.post("/", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload an Excel (.xlsx) or CSV file." });
    }

    const title = (req.body.title || "").trim();
    if (!title) return res.status(400).json({ error: "Assessment title is required." });

    const max = parseMax(req.body);
    const result = analyze(await parseUpload(req.file), max);

    const saved = await Assessment.create({
      user: req.userId,
      title,
      batch: (req.body.batch || "").trim(),
      max,
      studentCount: result.students.length,
      ...result,
    });

    res.status(201).json(saved);
  } catch (err) {
    if (err.status === 400 || err.name === "CsvError") {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

// History list (summary only, without student details)
router.get("/", async (req, res, next) => {
  try {
    const list = await Assessment.find({ user: req.userId })
      .select("-students -classAverages")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    next(err);
  }
});

// Full report of one assessment
router.get("/:id", checkId, async (req, res, next) => {
  try {
    const item = await Assessment.findOne({ _id: req.params.id, user: req.userId });
    if (!item) return res.status(404).json({ error: "Assessment not found." });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// Download report as CSV
router.get("/:id/export", checkId, async (req, res, next) => {
  try {
    const item = await Assessment.findOne({ _id: req.params.id, user: req.userId });
    if (!item) return res.status(404).json({ error: "Assessment not found." });

    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      ["Roll No", "Name", ...SECTIONS, "Total", "Percent", "Weak Sections"].join(","),
    ];

    item.students.forEach((s) => {
      lines.push(
        [
          esc(s.roll ?? ""),
          esc(s.name),
          ...SECTIONS.map((sec) => `${s.marks[sec].score}/${s.marks[sec].max}`),
          `${s.total}/${s.maxTotal}`,
          `${s.percent}%`,
          esc(s.weak.map((w) => w.section).join(" | ") || "None"),
        ].join(",")
      );
    });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="report-${item._id}.csv"`);
    res.send("\uFEFF" + lines.join("\n"));
  } catch (err) {
    next(err);
  }
});

// Delete
router.delete("/:id", checkId, async (req, res, next) => {
  try {
    const item = await Assessment.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!item) return res.status(404).json({ error: "Assessment not found." });
    res.json({ message: "Deleted successfully." });
  } catch (err) {
    next(err);
  }
});

module.exports = router;