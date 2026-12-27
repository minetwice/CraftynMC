const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");

const ChatUser = require("../models/ChatUser");
const ChatMessage = require("../models/ChatMessage");
const ChatImage = require("../models/ChatImage");
const { chatKey } = require("../models/ChatMessage");

const router = express.Router();
router.use(express.json({ limit: "6mb" }));

const NAME_RE = /^[a-zA-Z0-9_ ]{2,20}$/;
const MAX_TEXT = 1000;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

function dbReady(res) {
    if (mongoose.connection.readyState === 1) return true;
    res.status(503).json({ error: "Database connected nahi hai. Chat ke liye MongoDB chahiye." });
    return false;
}

function cleanName(v) {
    return String(v || "").trim().replace(/\s+/g, " ").slice(0, 20);
}

async function userFromToken(token) {
    if (!token) return null;
    return ChatUser.findOne({ token: String(token) });
}

function shapeMessage(m, me) {
    return {
        id: String(m._id),
        from: m.from,
        to: m.to,
        text: m.text || "",
        imageUrl: m.imageId ? "/api/chat/image/" + String(m.imageId) : null,
        mine: String(m.from).toLowerCase() === String(me).toLowerCase(),
        at: m.createdAt,
        readAt: m.readAt || null,
    };
}

/* POST /api/chat/login  { name }  — naam se account banta hai (ya wahi wapas milta hai) */
router.post("/api/chat/login", async (req, res) => {
    try {
        if (!dbReady(res)) return;
        const display = cleanName((req.body || {}).name);
        if (!NAME_RE.test(display)) {
            return res.status(400).json({
                error: "Naam 2-20 akshar ka ho: letters, numbers, underscore ya space.",
            });
        }
        const key = display.toLowerCase();
        let user = await ChatUser.findOne({ name: key });
        let isNew = false;
        if (!user) {
            user = await ChatUser.create({
                name: key,
                displayName: display,
                token: crypto.randomBytes(24).toString("hex"),
            });
            isNew = true;
        } else {
            user.displayName = display;
            user.lastSeen = new Date();
            await user.save();
        }
        const totalUsers = await ChatUser.countDocuments({});
        res.json({
            user: { id: String(user._id), name: user.displayName, token: user.token },
            totalUsers,
            isNew,
        });
    } catch (e) {
        console.error("[chat] login", e);
        res.status(500).json({ error: "Chat login fail ho gaya." });
    }
});

/* GET /api/chat/stats — kitne log app me login kar chuke hain */
router.get("/api/chat/stats", async (req, res) => {
    try {
        if (!dbReady(res)) return;
        const totalUsers = await ChatUser.countDocuments({});
        res.json({ totalUsers });
    } catch (e) {
        console.error("[chat] stats", e);
        res.status(500).json({ error: "Stats fail ho gaya." });
    }
});

/* GET /api/chat/users?token=… — baaki sab users + last message + unread */
router.get("/api/chat/users", async (req, res) => {
    try {
        if (!dbReady(res)) return;
        const me = await userFromToken(req.query.token);
        if (!me) return res.status(401).json({ error: "Token galat hai. Dobara login karo." });

        const users = await ChatUser.find({ name: { $ne: me.name } }).lean();
        const msgs = await ChatMessage.find({ $or: [{ from: me.name }, { to: me.name }] })
            .sort({ createdAt: -1 })
            .limit(1000)
            .lean();

        const last = {};
        const unread = {};
        msgs.forEach((m) => {
            const c = m.conversation;
            if (!last[c]) {
                last[c] = {
                    text: m.text || "",
                    hasImage: !!m.imageId,
                    at: m.createdAt,
                    mine: String(m.from).toLowerCase() === me.name,
                };
            }
            if (String(m.to).toLowerCase() === me.name && !m.readAt) {
                unread[m.from] = (unread[m.from] || 0) + 1;
            }
        });

        const out = users.map((u) => {
            const l = last[chatKey(me.name, u.name)];
            return {
                key: u.name,
                name: u.displayName || u.name,
                lastText: l ? l.text || (l.hasImage ? "Photo" : "") : "",
                lastAt: l ? l.at : null,
                lastMine: l ? l.mine : false,
                unread: unread[u.name] || 0,
            };
        });
        out.sort((a, b) => new Date(b.lastAt || 0) - new Date(a.lastAt || 0));

        res.json({
            me: { key: me.name, name: me.displayName || me.name },
            users: out,
        });
    } catch (e) {
        console.error("[chat] users", e);
        res.status(500).json({ error: "Users list fail ho gayi." });
    }
});

/* GET /api/chat/messages?token=…&peer=…&after=<iso> */
router.get("/api/chat/messages", async (req, res) => {
    try {
        if (!dbReady(res)) return;
        const me = await userFromToken(req.query.token);
        if (!me) return res.status(401).json({ error: "Token galat hai." });
        const peer = String(req.query.peer || "").toLowerCase();
        if (!peer) return res.status(400).json({ error: "peer chahiye." });

        const conv = chatKey(me.name, peer);
        const q = { conversation: conv };
        if (req.query.after) {
            const d = new Date(req.query.after);
            if (!isNaN(d.getTime())) q.createdAt = { $gt: d };
        }

        const msgs = await ChatMessage.find(q).sort({ createdAt: 1 }).limit(300).lean();

        await ChatMessage.updateMany(
            { conversation: conv, to: me.name, readAt: null },
            { $set: { readAt: new Date() } }
        );

        res.json({ messages: msgs.map((m) => shapeMessage(m, me.name)) });
    } catch (e) {
        console.error("[chat] messages", e);
        res.status(500).json({ error: "Messages load nahi hue." });
    }
});

/* POST /api/chat/messages  { token, to, text } */
router.post("/api/chat/messages", async (req, res) => {
    try {
        if (!dbReady(res)) return;
        const body = req.body || {};
        const me = await userFromToken(body.token);
        if (!me) return res.status(401).json({ error: "Token galat hai." });

        const to = String(body.to || "").toLowerCase();
        const peer = await ChatUser.findOne({ name: to });
        if (!peer) return res.status(404).json({ error: "Ye user nahi mila." });

        const text = String(body.text || "").trim();
        if (!text) return res.status(400).json({ error: "Message khali hai." });
        if (text.length > MAX_TEXT) return res.status(400).json({ error: "Message bahut lamba hai." });

        const msg = await ChatMessage.create({
            conversation: chatKey(me.name, to),
            from: me.name,
            to,
            text,
        });
        res.json({ message: shapeMessage(msg, me.name) });
    } catch (e) {
        console.error("[chat] send", e);
        res.status(500).json({ error: "Message bhej nahi paya." });
    }
});

/* POST /api/chat/upload  { token, to, data(base64), mime } — photo bhejo */
router.post("/api/chat/upload", async (req, res) => {
    try {
        if (!dbReady(res)) return;
        const body = req.body || {};
        const me = await userFromToken(body.token);
        if (!me) return res.status(401).json({ error: "Token galat hai." });

        const to = String(body.to || "").toLowerCase();
        const peer = await ChatUser.findOne({ name: to });
        if (!peer) return res.status(404).json({ error: "Ye user nahi mila." });

        const mime = String(body.mime || "image/jpeg");
        if (!/^image\/(jpeg|png|webp)$/.test(mime)) {
            return res.status(400).json({ error: "Sirf JPEG, PNG ya WEBP image chalegi." });
        }

        let data = String(body.data || "").replace(/^data:image\/\w+;base64,/, "");
        if (!data) return res.status(400).json({ error: "Image data khali hai." });
        const buf = Buffer.from(data, "base64");
        if (!buf.length) return res.status(400).json({ error: "Image padhi nahi ja saki." });
        if (buf.length > MAX_IMAGE_BYTES) {
            return res.status(413).json({ error: "Image 2 MB se choti honi chahiye." });
        }

        const img = await ChatImage.create({ mime, data: buf, size: buf.length });
        const msg = await ChatMessage.create({
            conversation: chatKey(me.name, to),
            from: me.name,
            to,
            text: "",
            imageId: img._id,
        });
        res.json({ message: shapeMessage(msg, me.name) });
    } catch (e) {
        console.error("[chat] upload", e);
        res.status(500).json({ error: "Photo upload fail ho gayi." });
    }
});

/* GET /api/chat/image/:id — photo dikhao */
router.get("/api/chat/image/:id", async (req, res) => {
    try {
        if (!dbReady(res)) return;
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).end();
        const img = await ChatImage.findById(req.params.id).lean();
        if (!img) return res.status(404).end();
        res.set("Content-Type", img.mime || "image/jpeg");
        res.set("Cache-Control", "public, max-age=86400");
        res.send(img.data);
    } catch (e) {
        console.error("[chat] image", e);
        res.status(500).end();
    }
});

module.exports = router;
