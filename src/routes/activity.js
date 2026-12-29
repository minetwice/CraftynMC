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

/* POST /api/visit — called once when the site opens.
   A guest is stored as "guest:<browser id>" so two guests on the same day are
   two visitors, not one shared "guest" row. */
router.post("/api/visit", async (req, res) => {
    try {
        const me = await whoAmI(req);
        const source = String((req.body && req.body.source) || "web").slice(0, 12);
        const vid = String((req.body && req.body.vid) || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24);
        const person = me.username === "guest" ? ("guest:" + (vid || "anon")) : me.username;
        const day = today();
        const now = new Date();

        await Visit.updateOne(
            { username: person, day },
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
                    players: { $addToSet: { $cond: [{ $not: [{ $regexMatch: { input: "$username", regex: "^guest" } }] }, "$username", "$$REMOVE"] } },
                    guests: { $sum: { $cond: [{ $regexMatch: { input: "$username", regex: "^guest" } }, 1, 0] } },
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
            visitors: people.filter(function (u) { return !/^guest/.test(String(u)); }).length,
            guests: people.filter(function (u) { return /^guest/.test(String(u)); }).length,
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

        const isGuestName = (n) => /^guest/.test(String(n || ""));
        const names = todays.filter((r) => !isGuestName(r.username)).map((r) => r.username);
        const users = await User.find({ username: { $in: names } })
            .select("username uuid skinPngBase64 lastSource lastSeen")
            .lean();
        const byName = {};
        users.forEach((u) => { byName[u.username.toLowerCase()] = u; });

        const online = todays.map((r) => {
            const u = byName[String(r.username).toLowerCase()];
            return {
                username: r.username,
                guest: isGuestName(r.username),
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

/* ============================================================
   GET /admin/audience?days=14
   The audience picture: every day how many people came, how many were
   signed in, how many were guests, how many came BACK (seen on an
   earlier day) and how many accounts were created that day.
   ============================================================ */
router.get("/admin/audience", requireAuth, async (req, res) => {
    try {
        if (req.user.role !== "admin" && req.user.role !== "superadmin") {
            return res.status(403).json({ error: "Admins only." });
        }

        const days = Math.min(60, Math.max(3, parseInt(req.query.days, 10) || 14));

        /* IST day keys, oldest -> newest */
        const keys = [];
        for (let i = days - 1; i >= 0; i--) {
            keys.push(new Date(Date.now() - i * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10));
        }
        const from = keys[0];

        const [visits, seenBefore, signups] = await Promise.all([
            Visit.find({ day: { $gte: from } }).select("username day visits").lean(),
            Visit.distinct("username", { day: { $lt: from } }),
            User.find({ createdAt: { $gte: new Date(Date.now() - (days - 1) * 86400000) } })
                .select("username createdAt")
                .lean(),
        ]);

        const isGuest = (n) => /^guest/.test(String(n || ""));

        /* bucket the visits per day */
        const byDay = {};
        keys.forEach((k) => { byDay[k] = { people: new Set(), loggedIn: new Set(), guests: new Set(), visits: 0 }; });
        visits.forEach((v) => {
            const b = byDay[v.day];
            if (!b) return;
            b.visits += v.visits || 0;
            b.people.add(v.username);
            if (isGuest(v.username)) b.guests.add(v.username);
            else b.loggedIn.add(v.username);
        });

        /* accounts created per IST day */
        const newByDay = {};
        signups.forEach((u) => {
            const k = new Date(new Date(u.createdAt).getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
            newByDay[k] = (newByDay[k] || 0) + 1;
        });

        const seen = new Set(seenBefore);
        const rows = [];
        let uniqueEver = seenBefore.length;

        keys.forEach((k) => {
            const b = byDay[k];
            let returning = 0;
            b.people.forEach((p) => { if (seen.has(p)) returning++; });
            const visitors = b.people.size;
            rows.push({
                day: k,
                visitors,
                loggedIn: b.loggedIn.size,
                guests: b.guests.size,
                returning,
                fresh: Math.max(0, visitors - returning),
                newAccounts: newByDay[k] || 0,
                visits: b.visits,
                returnPct: visitors ? Math.round((returning / visitors) * 100) : 0,
            });
            b.people.forEach((p) => seen.add(p));
        });

        uniqueEver = seen.size;
        rows.reverse();   // newest first for the table

        const todayRow = rows[0] || { visitors: 0, loggedIn: 0, guests: 0, returning: 0, newAccounts: 0, visits: 0 };

        /* "online now" = a signed-in player seen in the last two minutes */
        const onlineNow = await User.countDocuments({ lastSeen: { $gte: new Date(Date.now() - 2 * 60 * 1000) } });

        res.json({
            days,
            from,
            today: {
                day: todayRow.day,
                visitors: todayRow.visitors,
                loggedIn: todayRow.loggedIn,
                guests: todayRow.guests,
                returning: todayRow.returning,
                newAccounts: todayRow.newAccounts,
                visits: todayRow.visits,
                onlineNow,
            },
            rows,
            totals: {
                uniqueEver,
                visitorsInRange: rows.reduce((n, r) => n + r.visitors, 0),
                returningInRange: rows.reduce((n, r) => n + r.returning, 0),
                newAccountsInRange: rows.reduce((n, r) => n + r.newAccounts, 0),
                returnRate: rows.length
                    ? Math.round((rows.reduce((n, r) => n + r.returning, 0) / Math.max(1, rows.reduce((n, r) => n + r.visitors, 0))) * 100)
                    : 0,
            },
        });
    } catch (e) {
        console.error("[audience]", e);
        res.status(500).json({ error: "Could not load the audience numbers." });
    }
});

module.exports = router;
