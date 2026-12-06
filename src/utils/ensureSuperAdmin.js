const User = require("../models/User");

/* Every permission the app knows about. */
const FULL = {
    canUploadSkins: true,
    canUploadCapes: true,
    canAccessPremiumMods: true,
    canAccessPremiumPlugins: true,
    canGiftCoins: true,
    canBanUsers: true,
    canEditUsers: true,
};

/**
 * Guarantee the owner account is a super admin with every permission.
 * Runs once on boot, so a fresh database or a role that got reset can never
 * leave the owner without access. Safe to run repeatedly.
 */
async function ensureSuperAdmin() {
    const username = String(process.env.SUPERADMIN_USERNAME || "Twicefear").trim();
    if (!username) return null;

    try {
        const user = await User.findOne({ username: new RegExp("^" + username.replace(/[^A-Za-z0-9_]/g, "") + "$", "i") });
        if (!user) {
            console.warn("[superadmin] account not found yet: " + username);
            return null;
        }

        let changed = false;

        if (user.role !== "superadmin") { user.role = "superadmin"; changed = true; }

        user.permissions = user.permissions || {};
        Object.keys(FULL).forEach((k) => {
            if (user.permissions[k] !== true) { user.permissions[k] = true; changed = true; }
        });

        if (user.isBanned) { user.isBanned = false; user.bannedAt = null; user.bannedBy = null; changed = true; }

        if (changed) {
            await user.save();
            console.log("[superadmin] " + user.username + " is now super admin with full permissions");
        } else {
            console.log("[superadmin] " + user.username + " already has full access");
        }

        return user.username;
    } catch (e) {
        console.warn("[superadmin] could not verify the owner account:", e.message);
        return null;
    }
}

module.exports = { ensureSuperAdmin, FULL_PERMISSIONS: FULL };
