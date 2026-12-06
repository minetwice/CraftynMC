const mongoose = require("mongoose");

/* One pending email confirmation for a login attempt. */
const LoginCodeSchema = new mongoose.Schema(
    {
        ticket: { type: String, required: true, unique: true, index: true },
        username: { type: String, required: true, index: true },
        email: { type: String, default: "" },
        codeHash: { type: String, required: true },
        attempts: { type: Number, default: 0 },
        used: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
        expiresAt: { type: Date, required: true },
    },
    { versionKey: false }
);

/* Mongo removes the row by itself once the code is dead */
LoginCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("LoginCode", LoginCodeSchema);
