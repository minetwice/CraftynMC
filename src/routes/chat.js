const express = require("express");
const Message = require("../models/Message");
const { conversationKey } = require("../models/Message");
const User = require("../models/User");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();
router.use(express.json());

const KEEP_DAYS = 7;
const KEEP_MS = KEEP_DAYS * 24 * 60 * 60 * 1000;
const MAX_LEN = 500;

function safeName(v) {
    return String(v || "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 32);
}

function shape(m, me) {
    return {
        id: String(m._id),
        from: m.from,
        to: m.to,
        text: m.text,
        mine: m.from.toLowerCase() === me.toLowerCase(),
        at: m.createdAt,
        expiresAt: m.expireAt,
        readAt: m.readAt || null,
        seen: !!m.readAt,
    };
}

// GET /api/chat/unread — how many messages are waiting, per conversation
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

        res.json({
            total: rows.length,
            conversations: Object.keys(per).map((k) => per[k]).sort((a, b) => new Date(b.latest) - new Date(a.latest)),
        });
    } catch (err) {
        res.status(500).json({ error: "Could not count unread messages." });
    }
});

// GET /api/chat/:username — thread with one player
router.get("/api/chat/:username", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const them = safeName(req.params.username);
        if (!them) return res.status(400).json({ error: "Bad username." });

        const key = conversationKey(me, them);
        const rows = await Message.find({ conversation: key }).sort({ createdAt: 1 }).limit(80).lean();

        // opening a thread marks their messages as read
        Message.updateMany({ conversation: key, to: me, readAt: null }, { readAt: new Date() }).catch(() => {});

        const last = rows.length ? rows[rows.length - 1] : null;
        res.json({
            with: them,
            keepDays: KEEP_DAYS,
            expiresAt: last ? last.expireAt : null,
            messages: rows.map((m) => shape(m, me)),
        });
    } catch (err) {
        res.status(500).json({ error: "Could not load the chat." });
    }
});

// POST /api/chat/:username — send a message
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

        const key = conversationKey(me, them);
        const expireAt = new Date(Date.now() + KEEP_MS);

        const msg = await Message.create({ conversation: key, from: me, to: target.username, text, expireAt });

        // a live conversation keeps the whole thread alive
        await Message.updateMany({ conversation: key }, { expireAt }).catch(() => {});

        res.json({ success: true, message: shape(msg.toObject(), me), expiresAt: expireAt });
    } catch (err) {
        res.status(500).json({ error: "Could not send the message." });
    }
});

// GET /api/chat — my recent conversations
router.get("/api/chat", requireAuth, async (req, res) => {
    try {
        const me = req.user.username;
        const rows = await Message.find({ $or: [{ from: me }, { to: me }] })
            .sort({ createdAt: -1 })
            .limit(200)
            .lean();

        const seen = {};
        rows.forEach((m) => {
            const other = m.from.toLowerCase() === me.toLowerCase() ? m.to : m.from;
            const k = other.toLowerCase();
            if (seen[k]) return;
            seen[k] = { with: other, last: m.text, at: m.createdAt, expiresAt: m.expireAt };
        });

        res.json({ conversations: Object.keys(seen).map((k) => seen[k]), keepDays: KEEP_DAYS });
    } catch (err) {
        res.status(500).json({ error: "Could not load conversations." });
    }
});

module.exports = router;
