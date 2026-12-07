const express = require("express");

const Asset = require("../models/Asset");
const User = require("../models/User");
const DailyStat = require("../models/DailyStat");
const CoinTransaction = require("../models/CoinTransaction");
const Review = require("../models/Review");
const Report = require("../models/Report");
const { requireAuth } = require("../middleware/requireAuth");
const { todayKey } = require("../utils/dailyStats");

const router = express.Router();
router.use(express.json());

const isAdmin = (req, res, next) => {
    if (req.user && (req.user.role === "admin" || req.user.role === "superadmin")) return next();
    return res.status(403).json({ error: "Access denied. Admin role required." });
};

// GET /admin/analytics — downloads per project, daily logins / online, totals.
router.get("/admin/analytics", requireAuth, isAdmin, async (req, res) => {
    try {
        const [assets, totalUsers, loggedInUsers, stats] = await Promise.all([
            Asset.find({}).select("name category downloadsCount views").lean(),
            User.countDocuments({}),
            User.countDocuments({ lastLogin: { $ne: null } }),
            DailyStat.find({}).sort({ date: -1 }).limit(14).lean(),
        ]);

        const projects = assets
            .map((a) => ({
                name: a.name,
                category: a.category,
                downloads: a.downloadsCount || 0,
                views: a.views || 0,
            }))
            .sort((x, y) => y.downloads - x.downloads || y.views - x.views);

        const totalDownloads = projects.reduce((s, p) => s + p.downloads, 0);
        const totalViews = projects.reduce((s, p) => s + p.views, 0);

        const days = stats.map((d) => ({
            date: d.date,
            logins: (d.logins || []).length,
            online: (d.onlineUsers || []).length,
            newUsers: d.newUsers || 0,
        }));

        const todayDoc = stats.find((d) => d.date === todayKey());
        const today = days.find((d) => d.date === todayKey()) ||
            { date: todayKey(), logins: 0, online: 0, newUsers: 0 };
        const todayPlayers = todayDoc ? (todayDoc.logins || []).slice().sort() : [];

        res.json({
            totals: {
                totalUsers,
                loggedInUsers,
                totalDownloads,
                totalViews,
                projects: projects.length,
            },
            today,
            todayPlayers,
            days,
            projects,
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to load analytics." });
    }
});


// GET /admin/analytics/daily — day by day: how many came, how many came BACK,
// and who spent the most time. This is what the admin panel shows.
router.get("/admin/analytics/daily", requireAuth, isAdmin, async (req, res) => {
    try {
        const days = Math.min(60, Math.max(3, parseInt(req.query.days, 10) || 14));
        const stats = await DailyStat.find({}).sort({ date: -1 }).limit(days).lean();

        const seenBefore = new Set();
        const rows = [];

        // walk oldest -> newest so "returning" means "we saw them on an earlier day"
        for (let i = stats.length - 1; i >= 0; i--) {
            const s = stats[i];
            const users = Array.isArray(s.onlineUsers) ? s.onlineUsers : [];
            const time = s.timeByUser || {};

            let returning = 0;
            users.forEach(function (u) { if (seenBefore.has(u)) returning++; });
            const fresh = Math.max(0, users.length - returning);

            let top = null;
            let total = 0;
            Object.keys(time).forEach(function (u) {
                const sec = Number(time[u]) || 0;
                total += sec;
                if (!top || sec > top.seconds) top = { username: u, seconds: sec };
            });

            rows.push({
                date: s.date,
                online: users.length,
                returning: returning,
                fresh: fresh,
                newUsers: s.newUsers || 0,
                repeatRate: users.length ? Math.round((returning / users.length) * 100) : 0,
                topUser: top,
                totalSeconds: total,
                avgSeconds: users.length ? Math.round(total / users.length) : 0,
            });

            users.forEach(function (u) { seenBefore.add(u); });
        }

        rows.reverse();   // newest first for the panel

        res.json({
            days: rows.length,
            rows: rows,
            totals: {
                uniqueEver: seenBefore.size,
                onlineToday: rows.length ? rows[0].online : 0,
                returningToday: rows.length ? rows[0].returning : 0,
                topToday: rows.length ? rows[0].topUser : null,
            },
        });
    } catch (err) {
        console.error("[analytics-daily]", err);
        res.status(500).json({ error: "Failed to load daily analytics." });
    }
});

/* ============================================================
   GET /admin/analytics/full?days=30
   Everything the admin dashboard needs in one payload: totals,
   growth, daily series, category split, top projects, top players,
   coin economy and the newest accounts.
   ============================================================ */
router.get("/admin/analytics/full", requireAuth, isAdmin, async (req, res) => {
    try {
        const days = Math.min(90, Math.max(7, parseInt(req.query.days, 10) || 30));
        const since = new Date(Date.now() - days * 86400000);
        const prevSince = new Date(Date.now() - days * 2 * 86400000);

        const [
            assets, users, newUsers, prevNewUsers, activeUsers, bannedUsers, staffUsers,
            coinSum, stats, coinsEarned, coinsSpent, topCoins, recentUsers, recentTx,
        ] = await Promise.all([
            Asset.find({}).select("name category downloadsCount views ratingAvg ratingCount coinCost createdAt").lean(),
            User.countDocuments({}),
            User.countDocuments({ createdAt: { $gte: since } }),
            User.countDocuments({ createdAt: { $gte: prevSince, $lt: since } }),
            User.countDocuments({ lastLogin: { $gte: since } }),
            User.countDocuments({ isBanned: true }),
            User.countDocuments({ role: { $in: ["admin", "superadmin", "moderator"] } }),
            User.aggregate([{ $group: { _id: null, total: { $sum: "$coins" } } }]),
            DailyStat.find({}).sort({ date: -1 }).limit(days).lean(),
            CoinTransaction.aggregate([
                { $match: { amount: { $gt: 0 }, createdAt: { $gte: since } } },
                { $group: { _id: "$reason", total: { $sum: "$amount" }, count: { $sum: 1 } } },
                { $sort: { total: -1 } },
            ]),
            CoinTransaction.aggregate([
                { $match: { amount: { $lt: 0 }, createdAt: { $gte: since } } },
                { $group: { _id: "$reason", total: { $sum: { $abs: "$amount" } }, count: { $sum: 1 } } },
                { $sort: { total: -1 } },
            ]),
            User.find({ role: { $nin: ["admin", "superadmin", "moderator"] } })
                .select("username displayName coins lastLogin createdAt premium")
                .sort({ coins: -1 }).limit(10).lean(),
            User.find({}).select("username displayName createdAt role coins").sort({ createdAt: -1 }).limit(10).lean(),
            CoinTransaction.find({}).sort({ createdAt: -1 }).limit(10).populate("userId", "username").lean(),
        ]);

        const totalDownloads = assets.reduce((n, a) => n + (a.downloadsCount || 0), 0);
        const totalViews = assets.reduce((n, a) => n + (a.views || 0), 0);

        const byCategory = {};
        assets.forEach((a) => {
            const c = a.category || "other";
            if (!byCategory[c]) byCategory[c] = { category: c, projects: 0, downloads: 0, views: 0 };
            byCategory[c].projects++;
            byCategory[c].downloads += a.downloadsCount || 0;
            byCategory[c].views += a.views || 0;
        });

        const series = stats.slice().reverse().map((d) => ({
            date: d.date,
            logins: (d.logins || []).length,
            online: (d.onlineUsers || []).length,
            newUsers: d.newUsers || 0,
        }));

        const topProjects = assets
            .map((a) => ({
                name: a.name,
                category: a.category,
                downloads: a.downloadsCount || 0,
                views: a.views || 0,
                rating: Math.round((a.ratingAvg || 0) * 10) / 10,
                conversion: a.views ? Math.round(((a.downloadsCount || 0) / a.views) * 100) : 0,
            }))
            .sort((x, y) => y.downloads - x.downloads)
            .slice(0, 10);

        const growth = {
            newUsers,
            prevNewUsers,
            changePct: prevNewUsers ? Math.round(((newUsers - prevNewUsers) / prevNewUsers) * 100) : (newUsers ? 100 : 0),
        };

        res.json({
            range: { days, since: since.toISOString() },
            kpis: {
                users,
                activeUsers,
                newUsers,
                bannedUsers,
                staffUsers,
                coinsCirculating: (coinSum[0] && coinSum[0].total) || 0,
                projects: assets.length,
                downloads: totalDownloads,
                views: totalViews,
                avgRating: assets.length
                    ? Math.round((assets.reduce((n, a) => n + (a.ratingAvg || 0), 0) / assets.length) * 10) / 10
                    : 0,
                conversionPct: totalViews ? Math.round((totalDownloads / totalViews) * 100) : 0,
                downloadsPerProject: assets.length ? Math.round(totalDownloads / assets.length) : 0,
            },
            growth,
            series,
            categories: Object.keys(byCategory).map((k) => byCategory[k]).sort((a, b) => b.downloads - a.downloads),
            topProjects,
            topPlayers: topCoins,
            economy: {
                earned: coinsEarned.map((r) => ({ reason: r._id, total: r.total, count: r.count })),
                spent: coinsSpent.map((r) => ({ reason: r._id, total: r.total, count: r.count })),
                earnedTotal: coinsEarned.reduce((n, r) => n + r.total, 0),
                spentTotal: coinsSpent.reduce((n, r) => n + r.total, 0),
            },
            recentUsers,
            recentTransactions: recentTx.map((t) => ({
                username: (t.userId && t.userId.username) || "unknown",
                amount: t.amount,
                reason: t.reason,
                at: t.createdAt,
            })),
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to load analytics." });
    }
});

/* ============================================================
   GET /admin/feedback — every rating and written feedback, as a
   mailbox. Admin only. Supports search and paging.
   ============================================================ */
router.get("/admin/feedback", requireAuth, isAdmin, async (req, res) => {
    try {
        const q = String(req.query.q || "").trim().slice(0, 60);
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const perPage = 30;

        const filter = {};
        if (q) {
            filter.$or = [
                { username: new RegExp(q, "i") },
                { text: new RegExp(q, "i") },
            ];
        }

        const [total, rows, unreadCount] = await Promise.all([
            Review.countDocuments(filter),
            Review.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * perPage).limit(perPage).lean(),
            Review.countDocuments({ seenByAdmin: false }),
        ]);

        const ids = rows.map((r) => r.assetId);
        const assets = await Asset.find({ _id: { $in: ids } }).select("name category").lean();
        const byId = {};
        assets.forEach((a) => { byId[String(a._id)] = a; });

        res.json({
            total,
            page,
            pages: Math.max(1, Math.ceil(total / perPage)),
            unread: unreadCount,
            items: rows.map((r) => ({
                id: String(r._id),
                assetId: String(r.assetId),
                project: (byId[String(r.assetId)] && byId[String(r.assetId)].name) || "Deleted project",
                category: (byId[String(r.assetId)] && byId[String(r.assetId)].category) || "",
                username: r.username,
                rating: r.rating,
                text: r.text || "",
                at: r.updatedAt || r.createdAt,
                seen: !!r.seenByAdmin,
            })),
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to load feedback." });
    }
});

// mark every piece of feedback as read (the mailbox "mark all read")
router.post("/admin/feedback/read", requireAuth, isAdmin, async (req, res) => {
    try {
        const r = await Review.updateMany({ seenByAdmin: false }, { seenByAdmin: true });
        res.json({ success: true, marked: r.modifiedCount || 0 });
    } catch (err) {
        res.status(500).json({ error: "Failed to mark feedback read." });
    }
});

/* GET /admin/reports — open player reports, newest first */
router.get("/admin/reports", requireAuth, isAdmin, async (req, res) => {
    try {
        const status = ["open", "resolved", "dismissed"].includes(String(req.query.status)) ? req.query.status : "open";
        const rows = await Report.find({ status }).sort({ createdAt: -1 }).limit(100).lean();
        res.json({
            total: rows.length,
            items: rows.map((r) => ({
                id: String(r._id),
                targetType: r.targetType,
                targetId: r.targetId,
                targetName: r.targetName,
                reason: r.reason,
                details: r.details,
                reporter: r.reporter,
                status: r.status,
                at: r.createdAt,
            })),
        });
    } catch (e) {
        res.status(500).json({ error: "Could not load reports." });
    }
});

/* POST /admin/reports/:id/resolve { status } */
router.post("/admin/reports/:id/resolve", requireAuth, isAdmin, async (req, res) => {
    try {
        const status = req.body && req.body.status === "dismissed" ? "dismissed" : "resolved";
        const row = await Report.findByIdAndUpdate(
            req.params.id,
            { status, handledBy: req.user.username, handledAt: new Date() },
            { new: true }
        );
        if (!row) return res.status(404).json({ error: "Report not found." });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: "Could not update the report." });
    }
});

module.exports = router;

