const mongoose = require("mongoose");

/* One chat message between two ChatUsers. `conversation` is the sorted key
   "a|b" so both sides of a thread read from one bucket. */
const ChatMessageSchema = new mongoose.Schema(
    {
        conversation: { type: String, required: true, index: true },
        from: { type: String, required: true, index: true },
        to: { type: String, required: true, index: true },
        text: { type: String, default: "" },
        imageId: { type: mongoose.Schema.Types.ObjectId, ref: "ChatImage", default: null },
        readAt: { type: Date, default: null },
        createdAt: { type: Date, default: Date.now },
    },
    { versionKey: false }
);

ChatMessageSchema.index({ conversation: 1, createdAt: 1 });

function chatKey(a, b) {
    return [String(a).toLowerCase(), String(b).toLowerCase()].sort().join("|");
}

module.exports = mongoose.model("ChatMessage", ChatMessageSchema);
module.exports.chatKey = chatKey;
