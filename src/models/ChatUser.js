const mongoose = require("mongoose");

/* Chat account: naam se login, koi password nahi.
   `name` is the lowercase key used everywhere in messages; `displayName` is
   what the user typed. `token` is what the app sends back with every request. */
const ChatUserSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, unique: true, index: true },
        displayName: { type: String, required: true },
        token: { type: String, required: true, unique: true, index: true },
        createdAt: { type: Date, default: Date.now },
        lastSeen: { type: Date, default: Date.now },
    },
    { versionKey: false }
);

module.exports = mongoose.model("ChatUser", ChatUserSchema);
