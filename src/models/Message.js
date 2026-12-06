const mongoose = require("mongoose");

/* One-to-one chat message.
   expireAt is a TTL field: Mongo deletes the document when it passes.
   Every new message in a conversation pushes expireAt on the whole thread to
   now + 7 days, so an active chat survives and an abandoned one is wiped. */
const MessageSchema = new mongoose.Schema(
    {
        conversation: { type: String, required: true, index: true }, // "alice|bob" sorted
        from: { type: String, required: true, index: true },
        to: { type: String, required: true, index: true },
        text: { type: String, required: true, maxlength: 500 },
        readAt: { type: Date, default: null },
        createdAt: { type: Date, default: Date.now },
        expireAt: { type: Date, required: true },
    },
    { versionKey: false }
);

// TTL: the moment expireAt passes, Mongo removes the row.
MessageSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

function conversationKey(a, b) {
    return [String(a).toLowerCase(), String(b).toLowerCase()].sort().join("|");
}

module.exports = mongoose.model("Message", MessageSchema);
module.exports.conversationKey = conversationKey;
