const express = require("express");
const { weekKey } = require("../utils/week");

// This week's online time. The counter resets itself the first time someone is
// seen in a new week, so the weekly board is a genuine weekly race.
function addWeekOnline(user, gap) {
    const W = weekKey(new Date());
    if (user.onlineWeekKey !== W) {
        // Archive the finished week first — the Monday payout reads it later,
        // after every counter has rolled over to zero.
        user.onlineWeekPrev = user.onlineWeek || 0;
        user.onlineWeekPrevKey = user.onlineWeekKey || "";
        user.onlineWeekKey = W;
        user.onlineWeek = 0;
    }
    user.onlineWeek = (user.onlineWeek || 0) + gap;
}
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const { requireAuth } = require("../middleware/requireAuth");
const { recordOnline, recordTime } = require("../utils/dailyStats");

const router = express.Router();
router.use(express.json());

// A user counts as "online" if seen within this window. The launcher talks to
// us less often than the website (only on Yggdrasil auth/join), so it gets a
// wider window.
const ONLINE_WINDOW_MS = 2 * 60 * 1000;
const LAUNCHER_WINDOW_MS = 30 * 60 * 1000;

function windowFor(source) {
    return source === "launcher" ? LAUNCHER_WINDOW_MS : ONLINE_WINDOW_MS;
}

const isAdmin = (req, res, next) => {
    if (req.user && (req.user.role === "admin" || req.user.role === "superadmin")) return next();
    return res.status(403).json({ error: "Access denied. Admin role required." });
};

// Heartbeat: the website pings this so we know who is online and from where.
// source is "web" for the site; the launcher can send "launcher".
router.post("/api/presence", requireAuth, async (req, res) => {
    try {
        const source = String((req.body && req.body.source) || "web").slice(0, 16);
        const now = Date.now();
        const prev = req.user.lastSeen ? new Date(req.user.lastSeen).getTime() : 0;
        // A brand-new session starts when the previous ping was outside the window.
        if (!prev || now - prev > windowFor(req.user.lastSource)) req.user.sessionStart = new Date();
        // Accumulate real online time (capped, so a long gap can never inflate it).
        if (prev) {
            const gap = Math.round((now - prev) / 1000);
            if (gap > 0 && gap <= 300) {
                req.user.onlineSeconds = (req.user.onlineSeconds || 0) + gap;
                addWeekOnline(req.user, gap);
                recordTime(req.user.username, gap);
            }
        }
        req.user.lastSeen = new Date();
        req.user.lastSource = source;
        await req.user.save();
        recordOnline(req.user.username);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: "Failed to record presence." });
    }
});

// Launcher heartbeat: the launcher app calls this so its players show up as
// "in launcher". Accepts a Bearer token (preferred) OR username + password.
//   POST /api/launcher/heartbeat
//   { "username": "Steve", "password": "..." }   (or Authorization: Bearer <token>)
// Public presence for one player — used by the directory, the profile
// dashboard and the chat header.
//   { state: "launcher" | "website" | "offline", online, lastSeen, source }
router.get("/api/presence/:username", async (req, res) => {
    try {
        const name = String(req.params.username || "").replace(/[^A-Za-z0-9_]/g, "");
        if (!name) return res.status(400).json({ error: "Bad username." });

        const user = await User.findOne({ username: new RegExp("^" + name + "$", "i") })
            .select("username lastSeen lastSource")
            .lean();
        if (!user) return res.status(404).json({ error: "Player not found." });

        const last = user.lastSeen ? new Date(user.lastSeen).getTime() : 0;
        const age = last ? Date.now() - last : Infinity;
        const launcher = user.lastSource === "launcher" && age <= LAUNCHER_WINDOW_MS;
        const website = user.lastSource !== "launcher" && age <= ONLINE_WINDOW_MS;

        const inGame = launcher && user.gameState === "game";

        res.json({
            username: user.username,
            online: launcher || website,
            game: {
                state: launcher ? (user.gameState || "menu") : "",
                server: launcher ? (user.gameServer || "") : "",
                since: launcher ? (user.gameSince || null) : null,
            },
            label: inGame
                ? (user.gameServer ? "Playing on " + user.gameServer : "Playing Minecraft")
                : launcher ? "In FearLauncher" : website ? "Online on the website" : "Offline",
            state: launcher ? "launcher" : website ? "website" : "offline",
            source: user.lastSource || null,
            lastSeen: user.lastSeen || null,
        });
    } catch (err) {
        res.status(500).json({ error: "Could not read presence." });
    }
});

router.post("/api/launcher/heartbeat", async (req, res) => {
    try {
        const body = req.body || {};
        let user = null;

        const header = req.headers.authorization || "";
        const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
        if (bearer) {
            try {
                const payload = jwt.verify(bearer, process.env.JWT_SECRET);
                user = await User.findById(payload.userId);
            } catch (e) { user = null; }
        }

        if (!user && body.username && body.password) {
            const found = await User.findOne({ username: String(body.username).trim() });
            if (found && (await bcrypt.compare(String(body.password), found.passwordHash))) user = found;
        }

        if (!user) return res.status(401).json({ error: "Invalid credentials." });

        /* the launcher tells us whether the player is in a world or in the menu */
        const state = String(body.state || "").toLowerCase();
        if (state === "game" || state === "menu") {
            if (user.gameState !== state) user.gameSince = new Date();
            user.gameState = state;
            user.gameServer = state === "game" ? String(body.server || "").slice(0, 60) : "";
        }

        const now = Date.now();
        const prev = user.lastSeen ? new Date(user.lastSeen).getTime() : 0;
        if (!prev || now - prev > LAUNCHER_WINDOW_MS) user.sessionStart = new Date();
        if (prev) {
            const gap = Math.round((now - prev) / 1000);
            if (gap > 0 && gap <= 1800) {
                user.onlineSeconds = (user.onlineSeconds || 0) + gap;
                addWeekOnline(user, gap);
                recordTime(user.username, gap);
            }
        }
        user.lastSeen = new Date();
        user.lastSource = "launcher";
        await user.save();
        recordOnline(user.username);

        res.json({ ok: true, user: user.username, coins: user.coins || 0, onlineFor: user.sessionStart });
    } catch (err) {
        res.status(500).json({ error: "Failed to record launcher presence." });
    }
});

// Admin: who is online / offline, how long they have been on, and their coins.
router.get("/admin/presence", requireAuth, isAdmin, async (req, res) => {
    try {
        const now = Date.now();
        const users = await User.find({})
            .select("username displayName role coins lastSeen lastSource sessionStart lastLogin isBanned")
            .lean();

        const online = [];
        const offline = [];

        users.forEach((u) => {
            const seen = u.lastSeen ? new Date(u.lastSeen).getTime() : 0;
            const isOn = !!seen && now - seen <= windowFor(u.lastSource);
            const start = u.sessionStart ? new Date(u.sessionStart).getTime() : seen;
            const secs = isOn ? Math.floor((now - start) / 1000) : null;
            const row = {
                username: u.username,
                displayName: u.displayName || u.username,
                role: u.role || "user",
                coins: u.coins || 0,
                source: u.lastSource || "",
                lastSeen: u.lastSeen || null,
                lastLogin: u.lastLogin || null,
                onlineForSeconds: secs,
                isBanned: !!u.isBanned,
            };
            if (isOn) online.push(row);
            else offline.push(row);
        });

        online.sort((a, b) => (a.onlineForSeconds || 0) - (b.onlineForSeconds || 0));
        offline.sort((a, b) => {
            const at = a.lastSeen ? new Date(a.lastSeen).getTime() : 0;
            const bt = b.lastSeen ? new Date(b.lastSeen).getTime() : 0;
            return bt - at;
        });

        res.json({
            totalUsers: users.length,
            onlineCount: online.length,
            offlineCount: offline.length,
            webOnline: online.filter((r) => r.source !== "launcher").length,
            launcherOnline: online.filter((r) => r.source === "launcher").length,
            windowSeconds: ONLINE_WINDOW_MS / 1000,
            online,
            offline: offline.slice(0, 300),
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to load presence." });
    }
});

/* GET /api/online — everyone the site can see right now, newest first */
router.get("/api/online", async (req, res) => {
    try {
        const now = Date.now();
        const users = await User.find({
            lastSeen: { $gte: new Date(now - LAUNCHER_WINDOW_MS) },
        })
            .select("username displayName uuid skinPngBase64 lastSeen lastSource gameState gameServer gameSince onlineSeconds")
            .limit(60)
            .lean();

        const players = users.map(function (u) {
            const age = u.lastSeen ? now - new Date(u.lastSeen).getTime() : Infinity;
            const launcher = u.lastSource === "launcher" && age <= LAUNCHER_WINDOW_MS;
            const website = u.lastSource !== "launcher" && age <= ONLINE_WINDOW_MS;
            if (!launcher && !website) return null;

            const inGame = launcher && u.gameState === "game";
            return {
                username: u.username,
                displayName: u.displayName || u.username,
                headUrl: u.skinPngBase64 ? "/skins/" + u.uuid + "_head.png" : null,
                state: inGame ? "game" : launcher ? "launcher" : "website",
                server: inGame ? (u.gameServer || "") : "",
                since: launcher ? (u.gameSince || null) : null,
                lastSeen: u.lastSeen,
                onlineSeconds: u.onlineSeconds || 0,
            };
        }).filter(Boolean);

        /* in-game first, then launcher, then website; newest activity on top */
        const rank = { game: 0, launcher: 1, website: 2 };
        players.sort(function (a, b) {
            if (rank[a.state] !== rank[b.state]) return rank[a.state] - rank[b.state];
            return new Date(b.lastSeen) - new Date(a.lastSeen);
        });

        res.json({
            total: players.length,
            inGame: players.filter(function (p) { return p.state === "game"; }).length,
            players: players,
        });
    } catch (e) {
        res.status(500).json({ error: "Could not load the online list." });
    }
});

module.exports = router;
