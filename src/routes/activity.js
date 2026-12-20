const express = require("express");
const jwt = require("jsonwebtoken");
const Visit = require("../models/Visit");
const User = require("../models/User");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();
router.use(express.json());

/* IST day key — the analytics day flips at midnight for the players */
function today() {
    const now = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    return now.toISOString().slice(0, 10);
}

/* the browser may or may not be signed in; a guest still counts */
async function whoAmI(req) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return { username: "guest", role: "" };
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(payload.userId).select("username role").lean();
        if (!user) return { username: "guest", role: "" };
        return { username: user.username, role: user.role || "" };
    } catch (e) {
        return { username: "guest", role: "" };
    }
}

/* POST /api/visit — called once when the site opens */
router.post("/api/visit", async (req, res) => {
    try {
        const me = await whoAmI(req);
        const source = String((req.body && req.body.source) || "web").slice(0, 12);
        const day = today();
        const now = new Date();

        await Visit.updateOne(
            { username: me.username, day },
            {
                $inc: { visits: 1 },
                $set: { lastSeen: now, source },
                $setOnInsert: { firstSeen: now },
            },
            { upsert: true }
        );

        res.json({ ok: true });
    } catch (e) {
        res.json({ ok: false });
    }
});

/* GET /admin/activity?days=7 — daily numbers + today's players */
router.get("/admin/activity", requireAuth, async (req, res) => {
    try {
        if (req.user.role !== "admin" && req.user.role !== "superadmin") {
            return res.status(403).json({ error: "Admins only." });
        }

        const days = Math.min(30, Math.max(1, parseInt(req.query.days, 10) || 7));
        const from = new Date(Date.now() - (days - 1) * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);

        const daily = await Visit.aggregate([
            { $match: { day: { $gte: from } } },
            {
                $group: {
                    _id: "$day",
                    players: { $addToSet: { $cond: [{ $ne: ["$username", "guest"] }, "$username", "$$REMOVE"] } },
                    guests: { $sum: { $cond: [{ $eq: ["$username", "guest"] }, 1, 0] } },
                    visits: { $sum: "$visits" },
                    launcher: { $sum: { $cond: [{ $eq: ["$source", "launcher"] }, 1, 0] } },
                },
            },
            { $project: { day: "$_id", _id: 0, visits: 1, guests: 1, launcher: 1, players: { $size: { $ifNull: ["$players", []] } } } },
            { $sort: { day: 1 } },
        ]);

        const day = today();
        const todays = await Visit.find({ day }).sort({ lastSeen: -1 }).limit(80).lean();

        /* unique visitors + new accounts across the selected range */
        const fromDate = new Date(Date.now() - (days - 1) * 86400000);
        const [uniq, signupRows] = await Promise.all([
            Visit.aggregate([
                { $match: { day: { $gte: from } } },
                { $group: { _id: null, people: { $addToSet: "$username" }, visits: { $sum: "$visits" } } },
            ]),
            User.find({ createdAt: { $gte: fromDate } })
                .select("username uuid skinPngBase64 role createdAt")
                .sort({ createdAt: -1 })
                .limit(50)
                .lean(),
        ]);

        const people = (uniq[0] && uniq[0].people) || [];
        const reach = {
            visitors: people.filter(function (u) { return u !== "guest"; }).length,
            guests: people.filter(function (u) { return u === "guest"; }).length,
            visits: (uniq[0] && uniq[0].visits) || 0,
            newUsers: signupRows.length,
        };

        const signups = signupRows.map(function (u) {
            return {
                username: u.username,
                role: u.role || "user",
                headUrl: u.skinPngBase64 ? "/skins/" + u.uuid + "_head.png" : null,
                createdAt: u.createdAt,
            };
        });

        const names = todays.filter((r) => r.username !== "guest").map((r) => r.username);
        const users = await User.find({ username: { $in: names } })
            .select("username uuid skinPngBase64 lastSource lastSeen")
            .lean();
        const byName = {};
        users.forEach((u) => { byName[u.username.toLowerCase()] = u; });

        const online = todays.map((r) => {
            const u = byName[String(r.username).toLowerCase()];
            return {
                username: r.username,
                guest: r.username === "guest",
                visits: r.visits,
                source: r.source,
                firstSeen: r.firstSeen,
                lastSeen: r.lastSeen,
                headUrl: u && u.skinPngBase64 ? "/skins/" + u.uuid + "_head.png" : null,
                online: u && u.lastSeen ? (Date.now() - new Date(u.lastSeen).getTime()) < 2 * 60 * 1000 : false,
            };
        });

        res.json({
            day,
            days,
            daily,
            reach,
            signups,
            today: online,
            totals: {
                playersToday: online.filter((o) => !o.guest).length,
                guestsToday: online.filter((o) => o.guest).length,
                onlineNow: online.filter((o) => o.online).length,
            },
        });
    } catch (e) {
        res.status(500).json({ error: "Could not load activity." });
    }
});

module.exports = router;
