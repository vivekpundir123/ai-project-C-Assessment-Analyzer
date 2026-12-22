const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Question",
  new mongoose.Schema(
    {
      type: { type: String, enum: ["DryRun", "Programming"] },
      topic: String,
      level: String,
      title: String,
      statement: String,
      referenceCode: String,
      tests: [{ input: String, expected: String }],
      marks: Number,
      status: { type: String, default: "draft" },
      verified: { type: Boolean, default: false },
      createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    { timestamps: true }
  )
);