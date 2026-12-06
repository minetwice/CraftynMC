#!/usr/bin/env node
/* Promote an account to super admin with every permission.
   Usage:  node scripts/make-superadmin.js Twicefear
   Needs MONGO_URI (or MONGODB_URI) in the environment. */
const mongoose = require("mongoose");
const User = require("../src/models/User");

const username = process.argv[2] || process.env.SUPERADMIN_USERNAME || "Twicefear";
const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

if (!uri) {
    console.error("Set MONGO_URI first, e.g. MONGO_URI='mongodb+srv://...' node scripts/make-superadmin.js " + username);
    process.exit(1);
}

(async () => {
    await mongoose.connect(uri);

    const user = await User.findOne({ username: new RegExp("^" + username + "$", "i") });
    if (!user) {
        console.error("No account called " + username);
        await mongoose.disconnect();
        process.exit(1);
    }

    user.role = "superadmin";
    user.isBanned = false;
    user.bannedAt = null;
    user.bannedBy = null;
    user.permissions = {
        canUploadSkins: true,
        canUploadCapes: true,
        canAccessPremiumMods: true,
        canAccessPremiumPlugins: true,
        canGiftCoins: true,
        canBanUsers: true,
        canEditUsers: true,
    };
    await user.save();

    console.log(user.username + " is now super admin with full permissions.");
    await mongoose.disconnect();
})();
