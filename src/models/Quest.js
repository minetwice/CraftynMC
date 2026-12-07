const mongoose = require("mongoose");

/* One row per player per quest per day. */
const QuestSchema = new mongoose.Schema(
    {
        username: { type: String, required: true, index: true },
        day: { type: String, required: true, index: true },     // YYYY-MM-DD (IST)
        questId: { type: String, required: true },
        progress: { type: Number, default: 0 },
        claimed: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
    },
    { versionKey: false }
);

QuestSchema.index({ username: 1, day: 1, questId: 1 }, { unique: true });

module.exports = mongoose.model("Quest", QuestSchema);
