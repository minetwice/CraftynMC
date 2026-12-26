"use strict";

/**
 * Plzz Awake Me — wake-up alarm API (CraftynMC / FearLauncher server ke andar).
 *
 * Lagane ka tarika (src/index.js):
 *   const buildAwakeRouter = require("./routes/awake");
 *   app.use("/awake", buildAwakeRouter());
 *
 * App me Server URL: https://<aapka-render-url>/awake
 *
 * Storage: MongoDB (mongoose) jab connected ho. Na ho to in-memory demo store
 * (server chalega, par restart par data mit jayega).
 */

const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const ALARM_COOLDOWN_MS = 10 * 1000;
const POLL_TIMEOUT_MS = 25 * 1000;
const MAX_EVENTS_PER_USER = 200;

/* ============================================================ mongoose ==== */

const awakeUserSchema = new mongoose.Schema(
    {
        username: { type: String, required: true },
        usernameLower: { type: String, required: true, unique: true },
        passwordHash: { type: String, required: true },
        token: { type: String, default: null, index: true },
        lastAlarmAt: { type: Number, default: 0 },
        createdAt: { type: Number, default: Date.now },
    },
    { collection: "awake_users" }
);

const awakeRequestSchema = new mongoose.Schema(
    {
        from: { type: String, required: true },
        to: { type: String, required: true },
        status: { type: String, default: "pending" }, // pending | accepted | declined
        createdAt: { type: Number, default: Date.now },
        respondedAt: { type: Number, default: 0 },
    },
    { collection: "awake_requests" }
);

const AwakeUser = mongoose.models.AwakeUser || mongoose.model("AwakeUser", awakeUserSchema);
const AwakeRequest = mongoose.models.AwakeRequest || mongoose.model("AwakeRequest", awakeRequestSchema);

function toUser(u) {
    if (!u) return null;
    return {
        id: String(u._id),
        username: u.username,
        usernameLower: u.usernameLower,
        passwordHash: u.passwordHash,
        token: u.token || null,
        lastAlarmAt: u.lastAlarmAt || 0,
    };
}

function toRequest(r) {
    if (!r) return null;
    return {
        id: String(r._id),
        from: r.from,
        to: r.to,
        status: r.status,
        createdAt: r.createdAt || 0,
        respondedAt: r.respondedAt || 0,
    };
}

function mongoStore() {
    return {
        kind: "mongo",
        async userByUsernameLower(lower) {
            return toUser(await AwakeUser.findOne({ usernameLower: lower }));
        },
        async userById(id) {
            if (!mongoose.isValidObjectId(id)) return null;
            return toUser(await AwakeUser.findById(id));
        },
        async userByToken(token) {
            if (!token) return null;
            return toUser(await AwakeUser.findOne({ token }));
        },
        async createUser(doc) {
            const u = await AwakeUser.create(doc);
            return toUser(u);
        },
        async updateUser(id, patch) {
            if (!mongoose.isValidObjectId(id)) return;
            await AwakeUser.updateOne({ _id: id }, { $set: patch });
        },
        async createRequest(doc) {
            const r = await AwakeRequest.create(doc);
            return toRequest(r);
        },
        async requestById(id) {
            if (!mongoose.isValidObjectId(id)) return null;
            return toRequest(await AwakeRequest.findById(id));
        },
        async updateRequest(id, patch) {
            if (!mongoose.isValidObjectId(id)) return;
            await AwakeRequest.updateOne({ _id: id }, { $set: patch });
        },
        async listAccepted(userId) {
            const rows = await AwakeRequest.find({
                status: "accepted",
                $or: [{ from: userId }, { to: userId }],
            });
            return rows.map(toRequest);
        },
        async listPendingIncoming(userId) {
            const rows = await AwakeRequest.find({ status: "pending", to: userId });
            return rows.map(toRequest);
        },
        async listPendingOutgoing(userId) {
            const rows = await AwakeRequest.find({ status: "pending", from: userId });
            return rows.map(toRequest);
        },
        async findPendingBetween(aId, bId) {
            const r = await AwakeRequest.findOne({
                status: "pending",
                $or: [
                    { from: aId, to: bId },
                    { from: bId, to: aId },
                ],
            });
            return toRequest(r);
        },
        async searchUsers(lower, limit) {
            const safe = lower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const rows = await AwakeUser.find({ usernameLower: { $regex: safe } }).limit(limit || 20);
            return rows.map(toUser);
        },
    };
}

/* ====================================================== in-memory store == */

function memoryStore() {
    const users = [];
    const requests = [];
    let n = 0;
    const nextId = () => "m" + ++n + "_" + crypto.randomBytes(4).toString("hex");

    return {
        kind: "memory",
        async userByUsernameLower(lower) {
            return users.find((u) => u.usernameLower === lower) || null;
        },
        async userById(id) {
            return users.find((u) => u.id === id) || null;
        },
        async userByToken(token) {
            if (!token) return null;
            return users.find((u) => u.token === token) || null;
        },
        async createUser(doc) {
            const u = { id: nextId(), lastAlarmAt: 0, createdAt: Date.now(), ...doc };
            users.push(u);
            return u;
        },
        async updateUser(id, patch) {
            const u = users.find((x) => x.id === id);
            if (u) Object.assign(u, patch);
        },
        async createRequest(doc) {
            const r = { id: nextId(), status: "pending", createdAt: Date.now(), respondedAt: 0, ...doc };
            requests.push(r);
            return r;
        },
        async requestById(id) {
            return requests.find((r) => r.id === id) || null;
        },
        async updateRequest(id, patch) {
            const r = requests.find((x) => x.id === id);
            if (r) Object.assign(r, patch);
        },
        async listAccepted(userId) {
            return requests.filter(
                (r) => r.status === "accepted" && (r.from === userId || r.to === userId)
            );
        },
        async listPendingIncoming(userId) {
            return requests.filter((r) => r.status === "pending" && r.to === userId);
        },
        async listPendingOutgoing(userId) {
            return requests.filter((r) => r.status === "pending" && r.from === userId);
        },
        async findPendingBetween(aId, bId) {
            return (
                requests.find(
                    (r) =>
                        r.status === "pending" &&
                        ((r.from === aId && r.to === bId) || (r.from === bId && r.to === aId))
                ) || null
            );
        },
        async searchUsers(lower, limit) {
            return users.filter((u) => u.usernameLower.includes(lower)).slice(0, limit || 20);
        },
    };
}

function defaultStore() {
    if (mongoose.connection.readyState === 1) return mongoStore();
    console.warn(
        "[awake] MongoDB connected nahi hai — in-memory demo store chal raha hai (restart par alarm users ud jayenge)."
    );
    return memoryStore();
}

/* ================================================================ router == */

function buildAwakeRouter(options) {
    const opts = options || {};
    const store = opts.store || defaultStore();

    const router = express.Router();
    router.use(express.json());

    /* ---- event queue (long-poll ke liye, memory me) ---- */
    let seq = 0;
    const queues = new Map(); // userId -> [{seq, type, from, at}]
    const waiters = new Map(); // userId -> Set({res, since, timer})

    function pushEvent(userId, event) {
        seq += 1;
        const item = { seq, ...event };
        if (!queues.has(userId)) queues.set(userId, []);
        const q = queues.get(userId);
        q.push(item);
        if (q.length > MAX_EVENTS_PER_USER) q.splice(0, q.length - MAX_EVENTS_PER_USER);

        const ws = waiters.get(userId);
        if (ws && ws.size) {
            for (const w of Array.from(ws)) {
                if (w.since < item.seq) {
                    clearTimeout(w.timer);
                    ws.delete(w);
                    if (!w.res.headersSent) w.res.json({ events: q.filter((e) => e.seq > w.since), seq });
                }
            }
        }
    }

    function eventsSince(userId, since) {
        const q = queues.get(userId) || [];
        return q.filter((e) => e.seq > since);
    }

    /* ---- auth middleware ---- */
    async function auth(req, res, next) {
        try {
            const h = req.headers.authorization || "";
            const m = /^Bearer\s+(.+)$/i.exec(h);
            if (!m) return res.status(401).json({ error: "Login karo (token invalid ya missing)." });
            const user = await store.userByToken(m[1].trim());
            if (!user) return res.status(401).json({ error: "Login karo (token invalid ya missing)." });
            req.awakeUser = user;
            next();
        } catch (e) {
            next(e);
        }
    }

    /* ---- register ---- */
    router.post("/api/register", async (req, res) => {
        try {
            const username = String((req.body && req.body.username) || "").trim();
            const password = String((req.body && req.body.password) || "");

            if (!/^[A-Za-z0-9_.]{3,20}$/.test(username)) {
                return res.status(400).json({ error: "Username 3-20 characters ka ho, sirf letters, numbers, _ ya ." });
            }
            if (password.length < 4) {
                return res.status(400).json({ error: "Password kam se kam 4 characters ka ho." });
            }
            const lower = username.toLowerCase();
            if (await store.userByUsernameLower(lower)) {
                return res.status(409).json({ error: "Yeh username pehle se liya hua hai." });
            }

            const passwordHash = await bcrypt.hash(password, 10);
            const token = crypto.randomBytes(24).toString("hex");
            const user = await store.createUser({ username, usernameLower: lower, passwordHash, token });
            res.status(201).json({ token: user.token, username: user.username });
        } catch (e) {
            console.error("[awake] register error:", e);
            res.status(500).json({ error: "Server error: " + e.message });
        }
    });

    /* ---- login ---- */
    router.post("/api/login", async (req, res) => {
        try {
            const username = String((req.body && req.body.username) || "").trim().toLowerCase();
            const password = String((req.body && req.body.password) || "");
            const user = await store.userByUsernameLower(username);
            if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
                return res.status(401).json({ error: "Username ya password galat hai." });
            }
            const token = crypto.randomBytes(24).toString("hex");
            await store.updateUser(user.id, { token });
            res.json({ token, username: user.username });
        } catch (e) {
            console.error("[awake] login error:", e);
            res.status(500).json({ error: "Server error: " + e.message });
        }
    });

    /* ---- me (friends + requests) ---- */
    router.get("/api/me", auth, async (req, res) => {
        try {
            const me = req.awakeUser;
            const accepted = await store.listAccepted(me.id);
            const friends = [];
            for (const r of accepted) {
                const otherId = r.from === me.id ? r.to : r.from;
                const u = await store.userById(otherId);
                if (u) friends.push({ username: u.username });
            }
            friends.sort((a, b) => a.username.localeCompare(b.username));

            const incoming = [];
            for (const r of await store.listPendingIncoming(me.id)) {
                const u = await store.userById(r.from);
                if (u) incoming.push({ id: r.id, from: u.username, createdAt: r.createdAt });
            }
            const outgoing = [];
            for (const r of await store.listPendingOutgoing(me.id)) {
                const u = await store.userById(r.to);
                if (u) outgoing.push({ id: r.id, to: u.username, createdAt: r.createdAt });
            }
            res.json({ username: me.username, friends, incoming, outgoing, seq });
        } catch (e) {
            console.error("[awake] me error:", e);
            res.status(500).json({ error: "Server error: " + e.message });
        }
    });

    /* ---- search ---- */
    router.get("/api/search", auth, async (req, res) => {
        try {
            const q = String(req.query.q || "").trim().toLowerCase();
            if (q.length < 2) return res.json({ users: [] });

            const me = req.awakeUser;
            const accepted = await store.listAccepted(me.id);
            const found = await store.searchUsers(q, 20);
            const users = found
                .filter((u) => u.id !== me.id)
                .map((u) => ({
                    username: u.username,
                    friend: accepted.some((r) => r.from === u.id || r.to === u.id),
                }));
            res.json({ users });
        } catch (e) {
            console.error("[awake] search error:", e);
            res.status(500).json({ error: "Server error: " + e.message });
        }
    });

    /* ---- friend request bhejo ---- */
    router.post("/api/friends/request", auth, async (req, res) => {
        try {
            const me = req.awakeUser;
            const name = String((req.body && req.body.username) || "").trim().toLowerCase();
            const target = await store.userByUsernameLower(name);
            if (!target) return res.status(404).json({ error: "Is naam ka koi user nahi mila." });
            if (target.id === me.id) return res.status(400).json({ error: "Khud ko request nahi bhej sakte." });

            const accepted = await store.listAccepted(me.id);
            if (accepted.some((r) => r.from === target.id || r.to === target.id)) {
                return res.status(409).json({ error: "Yeh pehle se aapki list me hai." });
            }

            const existing = await store.findPendingBetween(me.id, target.id);
            if (existing) {
                if (existing.from === target.id) {
                    await store.updateRequest(existing.id, { status: "accepted", respondedAt: Date.now() });
                    pushEvent(existing.from, { type: "accepted", from: me.username });
                    return res.json({ ok: true, status: "accepted" });
                }
                return res.json({ ok: true, status: "pending" });
            }

            const r = await store.createRequest({ from: me.id, to: target.id, status: "pending", createdAt: Date.now() });
            pushEvent(target.id, { type: "request", from: me.username });
            res.status(201).json({ ok: true, status: "pending", id: r.id });
        } catch (e) {
            console.error("[awake] request error:", e);
            res.status(500).json({ error: "Server error: " + e.message });
        }
    });

    /* ---- request accept / decline ---- */
    router.post("/api/friends/respond", auth, async (req, res) => {
        try {
            const me = req.awakeUser;
            const id = String((req.body && req.body.id) || "");
            const accept = !!(req.body && req.body.accept === true);
            const r = await store.requestById(id);
            if (!r || r.to !== me.id || r.status !== "pending") {
                return res.status(404).json({ error: "Request nahi mili." });
            }
            await store.updateRequest(r.id, { status: accept ? "accepted" : "declined", respondedAt: Date.now() });
            if (accept) pushEvent(r.from, { type: "accepted", from: me.username });
            res.json({ ok: true, status: accept ? "accepted" : "declined" });
        } catch (e) {
            console.error("[awake] respond error:", e);
            res.status(500).json({ error: "Server error: " + e.message });
        }
    });

    /* ---- alarm bhejo ---- */
    router.post("/api/alarm", auth, async (req, res) => {
        try {
            const me = req.awakeUser;
            const name = String((req.body && req.body.username) || "").trim().toLowerCase();
            const target = await store.userByUsernameLower(name);
            if (!target) return res.status(404).json({ error: "User nahi mila." });

            // khud par test alarm allowed hai (ek hi phone par test karne ke liye)
            const isSelf = target.id === me.id;
            const accepted = await store.listAccepted(me.id);
            const isFriend = accepted.some(
                (r) => (r.from === me.id && r.to === target.id) || (r.from === target.id && r.to === me.id)
            );
            if (!isSelf && !isFriend) {
                return res
                    .status(403)
                    .json({ error: "Alarm sirf un users ko bhej sakte ho jinhone aapko accept kiya ho." });
            }

            const now = Date.now();
            if (now - (me.lastAlarmAt || 0) < ALARM_COOLDOWN_MS) {
                return res.status(429).json({ error: "Thoda ruko — 10 second me ek hi alarm bhej sakte ho." });
            }
            await store.updateUser(me.id, { lastAlarmAt: now });
            pushEvent(target.id, { type: "alarm", from: me.username, at: now });
            res.json({ ok: true, sentTo: target.username, at: now });
        } catch (e) {
            console.error("[awake] alarm error:", e);
            res.status(500).json({ error: "Server error: " + e.message });
        }
    });

    /* ---- long poll events ---- */
    router.get("/api/events", auth, (req, res) => {
        const me = req.awakeUser;
        const since = Number(req.query.since || 0) || 0;
        const pending = eventsSince(me.id, since);
        if (pending.length) return res.json({ events: pending, seq });

        const entry = { res, since, timer: null };
        entry.timer = setTimeout(() => {
            const ws = waiters.get(me.id);
            if (ws) ws.delete(entry);
            if (!res.headersSent) res.json({ events: [], seq });
        }, POLL_TIMEOUT_MS);

        if (!waiters.has(me.id)) waiters.set(me.id, new Set());
        waiters.get(me.id).add(entry);

        req.on("close", () => {
            clearTimeout(entry.timer);
            const ws = waiters.get(me.id);
            if (ws) ws.delete(entry);
        });
    });

    /* ---- logout ---- */
    router.post("/api/logout", auth, async (req, res) => {
        try {
            await store.updateUser(req.awakeUser.id, { token: null });
            res.json({ ok: true });
        } catch (e) {
            res.status(500).json({ error: "Server error: " + e.message });
        }
    });

    /* ---- debug: is deploy me kaunse routes hain ---- */
    router.get("/debug", (req, res) => {
        const routes = [];
        router.stack.forEach((layer) => {
            if (layer.route) {
                routes.push(Object.keys(layer.route.methods).join(",").toUpperCase() + " " + layer.route.path);
            }
        });
        res.json({ version: "awake-4", store: store.kind, routes });
    });

    router.get("/health", (req, res) => res.json({ ok: true, service: "awake", store: store.kind, seq }));

    return router;
}

buildAwakeRouter.mongoStore = mongoStore;
buildAwakeRouter.memoryStore = memoryStore;

module.exports = buildAwakeRouter;
