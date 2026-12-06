const express = require("express");
const jwt = require("jsonwebtoken");
const announcement = require("../data/announcement");
const User = require("../models/User");
const Notification = require("../models/Notification");

const router = express.Router();
router.use(express.json());

// GET /api/announcement — public, so new visitors see it too
router.get("/api/announcement", (req, res) => {
    res.json({ announcement });
});

// POST /admin/announce — drop the announcement in every player's bell, in
// batches so a big user table never blocks the request.
router.post("/admin/announce", async (req, res) => {
    try {
        const header = req.headers.authorization || "";
        const token = header.startsWith("Bearer ") ? header.slice(7) : "";
        let me = null;
        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET);
            me = await User.findById(payload.userId).select("username role").lean();
        } catch (e) { me = null; }

        if (!me || (me.role !== "admin" && me.role !== "superadmin" && me.username !== "Twicefear")) {
            return res.status(403).json({ error: "Admins only." });
        }

        const users = await User.find({}).select("username").lean();
        const title = announcement.title;
        const body = announcement.subtitle;
        const rows = users.map((u) => ({
            user: u.username,
            type: "system",
            title,
            body,
            link: "/",
            read: false,
        }));

        let sent = 0;
        for (let i = 0; i < rows.length; i += 500) {
            const slice = rows.slice(i, i + 500);
            if (slice.length) { await Notification.insertMany(slice, { ordered: false }); sent += slice.length; }
        }

        res.json({ success: true, sent });
    } catch (err) {
        res.status(500).json({ error: "Could not send the announcement." });
    }
});

module.exports = router;
