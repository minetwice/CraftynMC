const express = require("express");
const Follow = require("../models/Follow");
const User = require("../models/User");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();

const ONLINE_WINDOW_MS = 2 * 60 * 1000;
const LAUNCHER_WINDOW_MS = 30 * 60 * 1000;

// GET /api/friends/online — the people I follow who are online right now
router.get("/api/friends/online", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const rows = await Follow.find({ follower: me }).select("following").limit(200).lean();
        const names = rows.map((r) => r.following).filter(Boolean);
        if (!names.length) return res.json({ friends: [] });

        const users = await User.find({ username: { $in: names } })
            .select("username displayName uuid skinPngBase64 lastSeen lastSource")
            .lean();

        const now = Date.now();
        const friends = users.map((u) => {
            const age = u.lastSeen ? now - new Date(u.lastSeen).getTime() : Infinity;
            const launcher = u.lastSource === "launcher" && age <= LAUNCHER_WINDOW_MS;
            const website = u.lastSource !== "launcher" && age <= ONLINE_WINDOW_MS;
            return {
                username: u.username,
                displayName: u.displayName || u.username,
                uuid: u.uuid,
                hasSkin: !!u.skinPngBase64,
                headUrl: u.skinPngBase64 ? "/skins/" + u.uuid + "_head.png" : null,
                state: launcher ? "launcher" : website ? "website" : "offline",
                online: launcher || website,
            };
        }).filter((f) => f.online);

        res.json({ friends });
    } catch (err) {
        res.status(500).json({ error: "Could not load online friends." });
    }
});

module.exports = router;
