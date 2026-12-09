const mongoose = require("mongoose");

/* One row per person per day, so "who came online today" is a cheap query. */
const VisitSchema = new mongoose.Schema(
    {
        username: { type: String, required: true, index: true },   // "guest" for logged-out visitors
        day: { type: String, required: true, index: true },        // YYYY-MM-DD (IST)
        source: { type: String, default: "web" },                  // web | launcher
        visits: { type: Number, default: 0 },
        firstSeen: { type: Date, default: Date.now },
        lastSeen: { type: Date, default: Date.now },
    },
    { versionKey: false }
);

VisitSchema.index({ username: 1, day: 1 }, { unique: true });
VisitSchema.index({ day: 1, lastSeen: -1 });

module.exports = mongoose.model("Visit", VisitSchema);
