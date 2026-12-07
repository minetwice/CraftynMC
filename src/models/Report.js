const mongoose = require("mongoose");

/* A player report against a project or another player. */
const ReportSchema = new mongoose.Schema(
    {
        targetType: { type: String, enum: ["asset", "player", "review"], required: true },
        targetId: { type: String, default: "" },
        targetName: { type: String, default: "" },
        reason: { type: String, required: true, maxlength: 60 },
        details: { type: String, default: "", maxlength: 800 },
        reporter: { type: String, required: true, index: true },
        status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open", index: true },
        handledBy: { type: String, default: "" },
        handledAt: { type: Date, default: null },
        createdAt: { type: Date, default: Date.now, index: true },
    },
    { versionKey: false }
);

module.exports = mongoose.model("Report", ReportSchema);
