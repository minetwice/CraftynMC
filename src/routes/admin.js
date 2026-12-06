const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { startEmailCode } = require("../utils/loginGuard");

const User = require("../models/User");
const { offlineUUID } = require("../utils/uuid");

const router = express.Router();
router.use(express.json());

const requireAdmin = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);

        if (!user) {
            return res.status(401).json({ error: "Unauthorized: User not found" });
        }

        const isAdminAccount = user.username === "Twicefear";

        if (user.role !== "admin" && user.role !== "superadmin" && !isAdminAccount) {
            return res.status(403).json({ error: "Forbidden: Admin access required" });
        }

        req.user = user;
        req.isAdminAccount = isAdminAccount;
        next();
    } catch (err) {
        return res.status(401).json({ error: "Unauthorized: Invalid token" });
    }
};

router.post("/admin/login", async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
        return res.status(401).json({ error: "Enter the admin username and password." });
    }

    /* The bootstrap account can always get in (env override first, then the
       built-in pair). Every other admin/superadmin signs in with the password
       they already have. */
    const bootUser = String(process.env.ADMIN_BOOT_USER || "Twicefear").toLowerCase();
    const bootPass = String(process.env.ADMIN_BOOT_PASS || "baiganmine1");
    const isBootstrap = username.toLowerCase() === bootUser && password === bootPass;

    let adminUser = await User.findOne({ username: new RegExp("^" + String(username).replace(/[^A-Za-z0-9_]/g, "") + "$", "i") });

    if (!adminUser) {
        if (!isBootstrap) return res.status(401).json({ error: "Invalid admin credentials" });

        const passwordHash = await bcrypt.hash(password, 10);
        const uuid = offlineUUID(username);

        adminUser = await User.create({
            username: username,
            uuid,
            passwordHash,
            role: "superadmin",
            coins: 999999,
            permissions: {
                canUploadSkins: true,
                canUploadCapes: true,
                canAccessPremiumMods: true,
                canAccessPremiumPlugins: true,
                canGiftCoins: true,
                canBanUsers: true,
                canEditUsers: true,
            },
        });
    } else {
        const roleOk = adminUser.role === "admin" || adminUser.role === "superadmin";
        let passOk = false;
        try { passOk = await bcrypt.compare(password, adminUser.passwordHash); } catch (e) { passOk = false; }

        /* an admin signs in with their own password; the bootstrap pair also works */
        if (!roleOk || !(passOk || isBootstrap)) {
            return res.status(401).json({ error: "Invalid admin credentials" });
        }
    }

    /* the owner must confirm the sign-in by email as well */
    const emailGate = await startEmailCode(adminUser);
    if (emailGate) {
        return res.json({
            needsEmailCode: true,
            ticket: emailGate.ticket,
            email: emailGate.emailMasked,
            mailed: emailGate.mailed,
            mailReady: emailGate.mailReady,
            message: emailGate.mailed
                ? "We sent a confirmation code to " + emailGate.emailMasked + "."
                : "Mail is not configured on the server, so no code could be sent.",
        });
    }

    const token = jwt.sign({ userId: adminUser._id }, process.env.JWT_SECRET, { expiresIn: "30d" });

    adminUser.activeSessionToken = token;
    adminUser.sessionLockedAt = new Date();
    adminUser.lastLogin = new Date();
    await adminUser.save();

    res.json({
        token,
        user: {
            username: adminUser.username,
            uuid: adminUser.uuid,
            coins: adminUser.coins,
            role: adminUser.role,
            permissions: adminUser.permissions,
        },
        message: "Admin login successful. Session locked - no other logins allowed.",
    });
});

router.post("/admin/logout", requireAdmin, async (req, res) => {
    if (req.isAdminAccount) {
        req.user.activeSessionToken = null;
        req.user.sessionLockedAt = null;
        await req.user.save();
    }
    res.json({ message: "Logged out successfully" });
});

router.get("/admin/users", requireAdmin, async (req, res) => {
    try {
        const users = await User.find().select("-passwordHash").sort({ createdAt: -1 });
        res.json({ users });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch users" });
    }
});

// Banned users list
router.get("/admin/bans", requireAdmin, async (req, res) => {
    try {
        const bans = await User.find({ isBanned: true })
            .select("-passwordHash -activeSessionToken")
            .sort({ bannedAt: -1 });
        res.json({ bans, count: bans.length });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch ban list" });
    }
});

router.get("/admin/users/:userId", requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId).select("-passwordHash");
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        res.json({ user });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch user" });
    }
});

router.post("/admin/users/:userId/ban", requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (user.username === "Twicefear") {
            return res.status(403).json({ error: "Cannot ban the admin account" });
        }

        const { ban, reason, duration } = req.body;

        if (ban) {
            user.isBanned = true;
            user.bannedAt = new Date();
            user.bannedBy = req.user.username;
            user.banReason = reason || "Violation of community rules";

            if (duration) {
                user.banExpiresAt = new Date(Date.now() + duration * 60 * 60 * 1000);
            } else {
                user.banExpiresAt = null;
            }

            await user.save();
            res.json({ message: `User ${user.username} has been banned`, user });
        } else {
            user.isBanned = false;
            user.bannedAt = null;
            user.bannedBy = null;
            user.banReason = null;
            user.banExpiresAt = null;
            await user.save();
            res.json({ message: `User ${user.username} has been unbanned`, user });
        }
    } catch (err) {
        res.status(500).json({ error: "Failed to update ban status" });
    }
});

router.post("/admin/users/:userId/suspend", requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (user.username === "Twicefear") {
            return res.status(403).json({ error: "Cannot suspend the admin account" });
        }

        const { suspend, reason, duration } = req.body;

        if (suspend) {
            user.isSuspended = true;
            user.suspendedAt = new Date();
            user.suspendedBy = req.user.username;
            user.suspendReason = reason || "Account under review by moderation";

            if (duration) {
                user.suspendExpiresAt = new Date(Date.now() + duration * 60 * 60 * 1000);
            } else {
                user.suspendExpiresAt = null;
            }

            await user.save();
            res.json({ message: `User ${user.username} has been suspended`, user });
        } else {
            user.isSuspended = false;
            user.suspendedAt = null;
            user.suspendedBy = null;
            user.suspendReason = null;
            user.suspendExpiresAt = null;
            await user.save();
            res.json({ message: `User ${user.username} has been unsuspended`, user });
        }
    } catch (err) {
        res.status(500).json({ error: "Failed to update suspension status" });
    }
});

router.post("/admin/users/:userId/role", requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        const { role } = req.body;
        if (!["user", "moderator", "admin", "superadmin"].includes(role)) {
            return res.status(400).json({ error: "Invalid role" });
        }

        /* the owner account can only be changed by another super admin */
        const ownerName = String(process.env.SUPERADMIN_USERNAME || "Twicefear").toLowerCase();
        if (user.username.toLowerCase() === ownerName && req.user.role !== "superadmin") {
            return res.status(403).json({ error: "Only a super admin can change the owner account" });
        }

        user.role = role;

        if (role === "moderator") {
            user.permissions.canBanUsers = true;
            user.permissions.canEditUsers = true;
        } else if (role === "superadmin") {
            user.permissions.canBanUsers = true;
            user.permissions.canEditUsers = true;
            user.permissions.canGiftCoins = true;
            user.permissions.canAccessPremiumMods = true;
            user.permissions.canAccessPremiumPlugins = true;
            user.permissions.canUploadSkins = true;
            user.permissions.canUploadCapes = true;
        } else if (role === "admin") {
            user.permissions.canBanUsers = true;
            user.permissions.canEditUsers = true;
            user.permissions.canGiftCoins = true;
            user.permissions.canAccessPremiumMods = true;
            user.permissions.canAccessPremiumPlugins = true;
        } else {
            user.permissions.canBanUsers = false;
            user.permissions.canEditUsers = false;
            user.permissions.canGiftCoins = false;
        }

        await user.save();

        res.json({ message: `User ${user.username} role updated to ${role}`, user });
    } catch (err) {
        res.status(500).json({ error: "Failed to update user role" });
    }
});

router.post("/admin/users/:userId/permissions", requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (user.username === "Twicefear") {
            return res.status(403).json({ error: "Cannot change admin account permissions" });
        }

        const permissions = req.body;

        Object.keys(permissions).forEach((key) => {
            if (user.permissions.hasOwnProperty(key)) {
                user.permissions[key] = permissions[key];
            }
        });

        await user.save();
        res.json({ message: "Permissions updated successfully", user });
    } catch (err) {
        res.status(500).json({ error: "Failed to update permissions" });
    }
});

router.post("/admin/users/:userId/gift-coins", requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        const { amount } = req.body;
        if (!amount || amount <= 0) {
            return res.status(400).json({ error: "Invalid amount" });
        }

        user.coins += amount;
        await user.save();

        res.json({
            message: `Gifted ${amount} coins to ${user.username}`,
            newBalance: user.coins,
            user,
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to gift coins" });
    }
});

router.get("/admin/stats", requireAdmin, async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const activeUsers = await User.countDocuments({
            lastLogin: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        });
        const totalCoins = await User.aggregate([{ $group: { _id: null, total: { $sum: "$coins" } } }]);
        const bannedUsers = await User.countDocuments({ isBanned: true });
        const premiumUsers = await User.countDocuments({ role: { $in: ["admin", "moderator"] } });

        res.json({
            totalUsers,
            activeUsers,
            totalCoins: totalCoins[0]?.total || 0,
            bannedUsers,
            premiumUsers,
            serverUptime: process.uptime(),
            memoryUsage: process.memoryUsage(),
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch stats" });
    }
});

router.get("/admin/activity", requireAdmin, async (req, res) => {
    try {
        const recentUsers = await User.find()
            .select("username lastLogin coins role isBanned")
            .sort({ lastLogin: -1 })
            .limit(10);

        const activity = recentUsers.map((user) => ({
            type: "login",
            username: user.username,
            timestamp: user.lastLogin,
            details: `${user.username} logged in`,
        }));

        res.json({ activity });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch activity" });
    }
});

router.delete("/admin/users/:userId", requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (user.username === "Twicefear") {
            return res.status(403).json({ error: "Cannot delete the admin account" });
        }

        await User.deleteOne({ _id: req.params.userId });
        res.json({ message: `User ${user.username} has been deleted` });
    } catch (err) {
        res.status(500).json({ error: "Failed to delete user" });
    }
});

router.post("/admin/users/:userId/reset-password", requireAdmin, async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (user.username === "Twicefear") {
            return res.status(403).json({ error: "Cannot reset admin account password" });
        }

        const { newPassword } = req.body;
        if (!newPassword || newPassword.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters" });
        }

        user.passwordHash = await bcrypt.hash(newPassword, 10);
        await user.save();

        res.json({ message: "Password reset successfully" });
    } catch (err) {
        res.status(500).json({ error: "Failed to reset password" });
    }
});

/* POST /admin/grant-superadmin { username } — full access in one call */
router.post("/admin/grant-superadmin", requireAdmin, async (req, res) => {
    try {
        if (req.user.role !== "superadmin") {
            return res.status(403).json({ error: "Only a super admin can do this." });
        }

        const username = String((req.body && req.body.username) || "").trim();
        if (!username) return res.status(400).json({ error: "Username required." });

        const user = await User.findOne({ username: new RegExp("^" + username.replace(/[^A-Za-z0-9_]/g, "") + "$", "i") });
        if (!user) return res.status(404).json({ error: "Player not found." });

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

        res.json({
            success: true,
            user: {
                username: user.username,
                role: user.role,
                permissions: user.permissions,
            },
        });
    } catch (err) {
        res.status(500).json({ error: "Could not grant super admin." });
    }
});

module.exports = router;
