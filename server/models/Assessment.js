const mongoose = require("mongoose");

const assessmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    batch: { type: String, trim: true, default: "" },
    max: {
      Written: Number,
      DryRun: Number,
      Programming: Number,
    },
    studentCount: Number,
    students: [mongoose.Schema.Types.Mixed],
    classAverages: [mongoose.Schema.Types.Mixed],
    weakestSection: mongoose.Schema.Types.Mixed,
    threshold: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Assessment", assessmentSchema);