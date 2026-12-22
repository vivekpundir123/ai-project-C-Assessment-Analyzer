const express = require("express");
const mongoose = require("mongoose");
const Question = require("../models/Question");
const auth = require("../middleware/auth");
const { generateQuestion } = require("../utils/generator");
const { runC } = require("../utils/judge");

const router = express.Router();

router.use(auth);

const checkId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid ID." });
  }
  next();
};

// Teacher: generate (draft status mein save hota hai)
router.post("/generate", async (req, res, next) => {
  try {
    const { type, topic, level, count = 1 } = req.body;
    if (!["DryRun", "Programming"].includes(type) || !(topic || "").trim()) {
      return res.status(400).json({ error: "Type (DryRun/Programming) and topic are required." });
    }

    const made = [];
    const errors = [];
    for (let i = 0; i < Math.min(Number(count) || 1, 5); i++) {
      try {
        const q = await generateQuestion(type, topic.trim(), level || "Easy");
        made.push(await Question.create({ ...q, createdBy: req.userId }));
      } catch (e) {
        console.error("Generate failed:", e.message);
        errors.push(e.message);
      }
    }
    if (made.length === 0) {
      return res.status(502).json({ error: `Generation failed: ${errors[0] || "unknown error"}` });
    }
    res.json(made);
  } catch (err) {
    next(err);
  }
});

// Teacher: apni saari questions (reference code ke saath, review ke liye)
router.get("/", async (req, res, next) => {
  try {
    res.json(await Question.find({ createdBy: req.userId }).sort({ createdAt: -1 }));
  } catch (err) {
    next(err);
  }
});

// Teacher: approve
router.patch("/:id/approve", checkId, async (req, res, next) => {
  try {
    const q = await Question.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.userId },
      { status: "approved" },
      { new: true }
    );
    if (!q) return res.status(404).json({ error: "Question not found." });
    res.json(q);
  } catch (err) {
    next(err);
  }
});

// Student: question lena (answer key mat bhejo)
router.get("/:id", checkId, async (req, res, next) => {
  try {
    const q = await Question.findOne({ _id: req.params.id, status: "approved" }).select(
      "-referenceCode -tests"
    );
    if (!q) return res.status(404).json({ error: "Question not found." });
    res.json(q);
  } catch (err) {
    next(err);
  }
});

// Student: submit
router.post("/:id/submit", checkId, async (req, res, next) => {
  try {
    const q = await Question.findOne({ _id: req.params.id, status: "approved" });
    if (!q) return res.status(404).json({ error: "Question not found." });

    const { code = "", answer = "" } = req.body;
    const norm = (s) => String(s).replace(/\r/g, "").trim();
    let passed = 0;

    if (q.type === "DryRun") {
      passed = norm(answer) === norm(q.tests[0].expected) ? q.tests.length : 0;
    } else {
      for (const t of q.tests) {
        const r = await runC(code, t.input);
        if (r.ok && norm(r.stdout) === norm(t.expected)) passed++;
      }
    }

    const score = Math.round((passed / q.tests.length) * q.marks * 10) / 10;
    res.json({ passed, total: q.tests.length, score, max: q.marks });
  } catch (err) {
    next(err);
  }
});

module.exports = router;