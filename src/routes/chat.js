const express = require("express");
const Message = require("../models/Message");
const { conversationKey } = require("../models/Message");
const Group = require("../models/Group");
const User = require("../models/User");
const CoinTransaction = require("../models/CoinTransaction");
const { notify } = require("../utils/notify");
const { bumpQuest } = require("../utils/quests");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();
router.use(express.json());

const KEEP_DAYS = 7;
const KEEP_MS = KEEP_DAYS * 24 * 60 * 60 * 1000;
const MAX_LEN = 500;

function safeName(v) {
    return String(v || "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 32);
}

/* ---------------- live updates (Server-Sent Events) ---------------- */
const streams = new Map();   // username(lower) -> Set(res)

function addStream(user, res) {
    const key = String(user).toLowerCase();
    if (!streams.has(key)) streams.set(key, new Set());
    streams.get(key).add(res);
}

function dropStream(user, res) {
    const key = String(user).toLowerCase();
    const set = streams.get(key);
    if (!set) return;
    set.delete(res);
    if (!set.size) streams.delete(key);
}

function push(user, event, data) {
    const set = streams.get(String(user).toLowerCase());
    if (!set) return;
    const payload = "event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n";
    set.forEach((res) => {
        try { res.write(payload); } catch (e) { /* dead socket */ }
    });
}

// GET /api/chat/stream — one long-lived connection per logged-in tab
router.get("/api/chat/stream", async (req, res, next) => {
    /* EventSource cannot set an Authorization header, so allow ?token= too */
    if (!req.headers.authorization && req.query.token) {
        req.headers.authorization = "Bearer " + req.query.token;
    }
    return requireAuth(req, res, next);
}, (req, res) => {
    res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
    });
    res.write("event: ready\ndata: {}\n\n");
    addStream(req.user.username, res);

    const beat = setInterval(() => { try { res.write(": ping\n\n"); } catch (e) {} }, 25000);
    req.on("close", () => { clearInterval(beat); dropStream(req.user.username, res); });
});

/* ---------------- helpers ---------------- */

/* head info for a batch of usernames, so the inbox can show real faces */
async function headMap(names) {
    const list = Array.from(new Set((names || []).map((n) => String(n || "").toLowerCase()).filter(Boolean)));
    if (!list.length) return {};
    const users = await User.find({ username: { $in: list.map((n) => new RegExp("^" + n + "$", "i")) } })
        .select("username displayName uuid skinPngBase64")
        .lean();
    const out = {};
    users.forEach((u) => {
        out[String(u.username).toLowerCase()] = {
            username: u.username,
            displayName: u.displayName || u.username,
            uuid: u.uuid,
            hasSkin: !!u.skinPngBase64,
            headUrl: u.skinPngBase64 ? "/skins/" + u.uuid + "_head.png" : null,
        };
    });
    return out;
}

function shape(m, me) {
    const mine = String(m.from).toLowerCase() === String(me).toLowerCase();
    return {
        id: String(m._id),
        from: m.from,
        to: m.to,
        text: m.text,
        mine,
        at: m.createdAt,
        expiresAt: m.expireAt,
        readAt: m.readAt || null,
        seen: !!m.readAt,
        gift: m.gift || 0,
        replyTo: m.replyTo && m.replyTo.id ? m.replyTo : null,
        reactions: (m.reactions || []).map((r) => ({ user: r.user, emoji: r.emoji })),
    };
}

function groupKey(id) {
    return "g:" + String(id);
}

async function myGroups(me) {
    const groups = await Group.find({ members: me }).sort({ createdAt: -1 }).lean();
    return groups.map((g) => ({ id: String(g._id), name: g.name, members: g.members, createdBy: g.createdBy }));
}

/* ---------------- inbox ---------------- */
router.get("/api/chat", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const rows = await Message.find({ $or: [{ from: me }, { to: me }, { conversation: /^g:/ }] })
            .sort({ createdAt: -1 })
            .limit(300)
            .lean();

        const groups = await myGroups(me);
        const mine = {};
        groups.forEach((g) => { mine[g.id] = g; });

        const seen = {};
        rows.forEach((m) => {
            if (String(m.conversation).startsWith("g:")) {
                const gid = String(m.conversation).slice(2);
                if (!mine[gid] || seen["g:" + gid]) return;
                seen["g:" + gid] = {
                    kind: "group",
                    with: mine[gid].name,
                    groupId: gid,
                    last: m.text,
                    at: m.createdAt,
                    expiresAt: m.expireAt,
                };
                return;
            }
            const other = String(m.from).toLowerCase() === me.toLowerCase() ? m.to : m.from;
            const k = String(other).toLowerCase();
            if (seen[k]) return;
            seen[k] = { kind: "dm", with: other, last: m.text, at: m.createdAt, expiresAt: m.expireAt };
        });

        const conversations = Object.keys(seen).map((k) => seen[k])
            .sort((a, b) => new Date(b.at) - new Date(a.at));

        /* real heads for the people in the list */
        const heads = await headMap(conversations.filter((c) => c.kind !== "group").map((c) => c.with));
        conversations.forEach((c) => {
            if (c.kind === "group") return;
            const h = heads[String(c.with).toLowerCase()];
            if (h) {
                c.uuid = h.uuid;
                c.hasSkin = h.hasSkin;
                c.headUrl = h.headUrl;
                c.displayName = h.displayName;
            }
        });

        /* groups with no messages yet still belong in the list */
        groups.forEach((g) => {
            if (!seen["g:" + g.id]) conversations.push({ kind: "group", with: g.name, groupId: g.id, last: "New group", at: g.createdAt || new Date(), expiresAt: null });
        });

        res.json({ conversations, groups, keepDays: KEEP_DAYS });
    } catch (err) {
        res.status(500).json({ error: "Could not load conversations." });
    }
});

router.get("/api/chat/unread", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const rows = await Message.find({ to: me, readAt: null }).select("from createdAt").lean();
        const per = {};
        rows.forEach((m) => {
            const k = String(m.from || "").toLowerCase();
            if (!per[k]) per[k] = { with: m.from, count: 0, latest: m.createdAt };
            per[k].count++;
            if (new Date(m.createdAt) > new Date(per[k].latest)) per[k].latest = m.createdAt;
        });
        res.json({ total: rows.length, conversations: Object.keys(per).map((k) => per[k]) });
    } catch (err) {
        res.status(500).json({ error: "Could not count unread messages." });
    }
});

/* ---------------- groups ---------------- */
router.post("/api/chat/groups", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const name = String((req.body && req.body.name) || "").trim().slice(0, 40);
        const members = Array.isArray(req.body && req.body.members) ? req.body.members.map(safeName).filter(Boolean) : [];
        if (!name) return res.status(400).json({ error: "Group needs a name." });

        const all = Array.from(new Set([me].concat(members))).slice(0, 12);
        const group = await Group.create({ name, members: all, createdBy: me });

        all.filter((m) => m.toLowerCase() !== me.toLowerCase()).forEach((m) => {
            notify(m, "message", "Added to " + name, me + " started a group chat.", "/");
            push(m, "group", { id: String(group._id), name, by: me });
        });

        res.json({ success: true, group: { id: String(group._id), name, members: all, createdBy: me } });
    } catch (err) {
        res.status(500).json({ error: "Could not create the group." });
    }
});

router.get("/api/chat/groups", requireAuth, async (req, res) => {
    try {
        res.json({ groups: await myGroups(req.user.username) });
    } catch (err) {
        res.status(500).json({ error: "Could not load groups." });
    }
});

router.get("/api/chat/group/:id", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const g = await Group.findById(req.params.id).lean();
        if (!g) return res.status(404).json({ error: "Group not found." });
        if (g.members.indexOf(me) === -1) return res.status(403).json({ error: "You are not in this group." });

        const rows = await Message.find({ conversation: groupKey(g._id) }).sort({ createdAt: 1 }).limit(100).lean();
        Message.updateMany({ conversation: groupKey(g._id), from: { $ne: me }, readAt: null }, { readAt: new Date() }).catch(() => {});

        res.json({
            group: { id: String(g._id), name: g.name, members: g.members },
            keepDays: KEEP_DAYS,
            messages: rows.map((m) => shape(m, me)),
        });
    } catch (err) {
        res.status(500).json({ error: "Could not load the group." });
    }
});

router.post("/api/chat/group/:id", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const text = String((req.body && req.body.text) || "").trim().slice(0, MAX_LEN);
        if (!text) return res.status(400).json({ error: "Message is empty." });

        const g = await Group.findById(req.params.id);
        if (!g) return res.status(404).json({ error: "Group not found." });
        if (g.members.indexOf(me) === -1) return res.status(403).json({ error: "You are not in this group." });

        const key = groupKey(g._id);
        const expireAt = new Date(Date.now() + KEEP_MS);
        const msg = await Message.create({ conversation: key, from: me, to: key, text, expireAt });
        await Message.updateMany({ conversation: key }, { expireAt }).catch(() => {});

        g.members.filter((m) => m.toLowerCase() !== me.toLowerCase()).forEach((m) => {
            push(m, "message", { conversation: key, from: me, text, at: msg.createdAt });
        });

        res.json({ success: true, message: shape(msg.toObject(), me) });
    } catch (err) {
        res.status(500).json({ error: "Could not send the message." });
    }
});

/* ---------------- reactions ---------------- */
router.post("/api/chat/message/:id/react", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const emoji = String((req.body && req.body.emoji) || "").slice(0, 8);
        if (!emoji) return res.status(400).json({ error: "Pick an emoji." });

        const msg = await Message.findById(req.params.id);
        if (!msg) return res.status(404).json({ error: "Message not found." });

        const list = (msg.reactions || []).filter((r) => String(r.user).toLowerCase() !== me.toLowerCase());
        const existing = (msg.reactions || []).find((r) => String(r.user).toLowerCase() === me.toLowerCase());
        if (!existing || existing.emoji !== emoji) list.push({ user: me, emoji });

        msg.reactions = list;
        await msg.save();

        res.json({ success: true, reactions: msg.reactions });
    } catch (err) {
        res.status(500).json({ error: "Could not react." });
    }
});

/* ---------------- typing ---------------- */
router.post("/api/chat/:username/typing", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const them = safeName(req.params.username);
        if (them) push(them, "typing", { from: me });
        res.json({ ok: true });
    } catch (err) {
        res.json({ ok: false });
    }
});

/* ---------------- coin gift ---------------- */
router.post("/api/chat/:username/gift", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const them = safeName(req.params.username);
        const amount = Math.max(1, Math.min(5000, parseInt((req.body && req.body.amount), 10) || 0));
        if (!them || them.toLowerCase() === me.toLowerCase()) return res.status(400).json({ error: "Pick another player." });
        if (!amount) return res.status(400).json({ error: "Enter an amount." });

        const target = await User.findOne({ username: new RegExp("^" + them + "$", "i") });
        if (!target) return res.status(404).json({ error: "Player not found." });

        const sender = await User.findOneAndUpdate(
            { _id: req.user._id, coins: { $gte: amount } },
            { $inc: { coins: -amount } },
            { new: true }
        );
        if (!sender) return res.status(400).json({ error: "Not enough coins." });

        target.coins = (target.coins || 0) + amount;
        await target.save();

        await CoinTransaction.create({ userId: sender._id, amount: -amount, reason: "gift_to:" + target.username, balanceAfter: sender.coins }).catch(() => {});
        await CoinTransaction.create({ userId: target._id, amount: amount, reason: "gift_from:" + sender.username, balanceAfter: target.coins }).catch(() => {});

        const key = conversationKey(me, target.username);
        const expireAt = new Date(Date.now() + KEEP_MS);
        const msg = await Message.create({
            conversation: key, from: me, to: target.username,
            text: "sent " + amount + " coins", gift: amount, expireAt,
        });
        await Message.updateMany({ conversation: key }, { expireAt }).catch(() => {});

        notify(target.username, "coins", "You got coins", me + " sent you " + amount + " coins.", "/");
        push(target.username, "message", { conversation: key, from: me, text: msg.text, at: msg.createdAt });

        res.json({ success: true, message: shape(msg.toObject(), me), coins: sender.coins });
    } catch (err) {
        res.status(500).json({ error: "Could not send coins." });
    }
});

/* ---------------- one to one ---------------- */
router.get("/api/chat/:username", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const them = safeName(req.params.username);
        if (!them) return res.status(400).json({ error: "Bad username." });

        const key = conversationKey(me, them);
        const rows = await Message.find({ conversation: key }).sort({ createdAt: 1 }).limit(80).lean();
        Message.updateMany({ conversation: key, to: me, readAt: null }, { readAt: new Date() }).catch(() => {});

        const last = rows.length ? rows[rows.length - 1] : null;
        const heads = await headMap([them]);
        res.json({
            with: them,
            them: heads[String(them).toLowerCase()] || { username: them, hasSkin: false, headUrl: null },
            keepDays: KEEP_DAYS,
            expiresAt: last ? last.expireAt : null,
            messages: rows.map((m) => shape(m, me)),
        });
    } catch (err) {
        res.status(500).json({ error: "Could not load the chat." });
    }
});

router.post("/api/chat/:username", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const them = safeName(req.params.username);
        const text = String((req.body && req.body.text) || "").trim().slice(0, MAX_LEN);
        if (!them) return res.status(400).json({ error: "Bad username." });
        if (!text) return res.status(400).json({ error: "Message is empty." });
        if (them.toLowerCase() === me.toLowerCase()) return res.status(400).json({ error: "You cannot message yourself." });

        const target = await User.findOne({ username: new RegExp("^" + them + "$", "i") }).select("username isBanned").lean();
        if (!target) return res.status(404).json({ error: "Player not found." });
        if (target.isBanned) return res.status(403).json({ error: "That account is banned." });

        const key = conversationKey(me, target.username);
        const expireAt = new Date(Date.now() + KEEP_MS);
        const reply = req.body && req.body.replyTo && req.body.replyTo.id
            ? { id: String(req.body.replyTo.id), from: String(req.body.replyTo.from || "").slice(0, 32), text: String(req.body.replyTo.text || "").slice(0, 120) }
            : undefined;

        const msg = await Message.create({ conversation: key, from: me, to: target.username, text, expireAt, replyTo: reply });
        await Message.updateMany({ conversation: key }, { expireAt }).catch(() => {});

        bumpQuest(me, "message");
        push(target.username, "message", { conversation: key, from: me, text, at: msg.createdAt });
        res.json({ success: true, message: shape(msg.toObject(), me), expiresAt: expireAt });
    } catch (err) {
        res.status(500).json({ error: "Could not send the message." });
    }
});

module.exports = router;
