const mongoose = require("mongoose");

/* Photo sent in chat, stored in Mongo (same pattern as skinPngBase64 on User)
   so it survives a Render restart. Served at /api/chat/image/:id */
const ChatImageSchema = new mongoose.Schema(
    {
        mime: { type: String, default: "image/jpeg" },
        data: { type: Buffer, required: true },
        size: { type: Number, default: 0 },
        createdAt: { type: Date, default: Date.now },
    },
    { versionKey: false }
);

module.exports = mongoose.model("ChatImage", ChatImageSchema);
