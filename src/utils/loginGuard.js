const crypto = require("crypto");
const LoginCode = require("../models/LoginCode");
const { sendLoginCode, mailReady } = require("./mailer");

const TTL_MS = 10 * 60 * 1000;
const MAX_TRIES = 5;

/* which accounts must confirm by email: env list, plus every super admin */
function protectedNames() {
    const list = String(process.env.LOGIN_EMAIL_ACCOUNTS || process.env.SUPERADMIN_USERNAME || "Twicefear")
        .split(",")
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean);
    return list;
}

function accountEmail() {
    return String(process.env.LOGIN_EMAIL || "ytd82774@gmail.com").trim();
}

function maskEmail(email) {
    const [name, domain] = String(email).split("@");
    if (!domain) return "your email";
    const shown = name.slice(0, 2) + "*".repeat(Math.max(1, name.length - 2));
    return shown + "@" + domain;
}

function hash(code) {
    return crypto.createHash("sha256").update(String(code)).digest("hex");
}

function needsEmailCode(user) {
    if (!user) return false;
    const name = String(user.username || "").toLowerCase();
    return user.role === "superadmin" || protectedNames().indexOf(name) !== -1;
}

/**
 * Start an email confirmation: stores a hashed code and mails it.
 * Returns { ticket, emailMasked, mailed } or null when the account is fine.
 */
async function startEmailCode(user) {
    if (!needsEmailCode(user)) return null;

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const ticket = crypto.randomBytes(24).toString("hex");
    const email = accountEmail();

    await LoginCode.create({
        ticket,
        username: user.username,
        email,
        codeHash: hash(code),
        expiresAt: new Date(Date.now() + TTL_MS),
    });

    const mailed = await sendLoginCode(email, code, user.username);
    return { ticket, emailMasked: maskEmail(email), mailed, mailReady: mailReady() };
}

/** Check a code. Returns { ok, username, error }. */
async function checkEmailCode(ticket, code) {
    if (!ticket || !code) return { ok: false, error: "Enter the code from your email." };

    const row = await LoginCode.findOne({ ticket });
    if (!row || row.used) return { ok: false, error: "This code is no longer valid. Sign in again." };
    if (new Date(row.expiresAt).getTime() < Date.now()) return { ok: false, error: "This code has expired. Sign in again." };
    if (row.attempts >= MAX_TRIES) return { ok: false, error: "Too many wrong codes. Sign in again." };

    if (row.codeHash !== hash(String(code).trim())) {
        row.attempts += 1;
        await row.save();
        return { ok: false, error: "Wrong code. Check your email and try again." };
    }

    row.used = true;
    await row.save();
    return { ok: true, username: row.username };
}

module.exports = { needsEmailCode, startEmailCode, checkEmailCode, accountEmail, maskEmail };
