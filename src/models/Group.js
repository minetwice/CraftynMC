const mongoose = require("mongoose");

/* A small group chat (party). Members are usernames. */
const GroupSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, maxlength: 40 },
        members: { type: [String], default: [], index: true },
        createdBy: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
    },
    { versionKey: false }
);

module.exports = mongoose.model("Group", GroupSchema);
