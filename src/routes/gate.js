const express = require("express");
const crypto = require("crypto");

const router = express.Router();
router.use(express.json());

/* The gate code lives in the environment. If it is missing we fall back to a
   known string and say so in the log — never silently open. */
const FALLBACK = "craftyn-gate-2026";
function gateCode() {
    const env = String(process.env.ADMIN_GATE_CODE || "").trim();
    if (!env) {
        if (!global.__gateWarned) {
            console.warn("[gate] ADMIN_GATE_CODE is not set — using the built-in code. Set it in the environment.");
            global.__gateWarned = true;
        }
        return FALLBACK;
    }
    return env;
}

function same(a, b) {
    const x = Buffer.from(String(a || ""));
    const y = Buffer.from(String(b || ""));
    if (x.length !== y.length) return false;
    return crypto.timingSafeEqual(x, y);
}

/* five tries per ten minutes, per IP */
const tries = new Map();
function tooMany(ip) {
    const now = Date.now();
    const row = tries.get(ip);
    if (!row || now - row.start > 10 * 60 * 1000) {
        tries.set(ip, { start: now, count: 1 });
        return false;
    }
    row.count++;
    return row.count > 5;
}

router.post("/api/gate", (req, res) => {
    const ip = req.ip || req.connection.remoteAddress || "unknown";
    if (tooMany(ip)) return res.status(429).json({ error: "Too many attempts. Wait a few minutes." });

    const code = String((req.body && req.body.code) || "").trim();
    if (!code) return res.status(400).json({ error: "Enter the security code." });

    if (!same(code, gateCode())) return res.status(403).json({ error: "Wrong security code." });

    tries.delete(ip);
    res.json({ ok: true });
});

module.exports = router;
