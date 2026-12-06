const nodemailer = require("nodemailer");

/* SMTP is optional: without it the code is printed to the server log so the
   owner can still get in, and the API says mail is not configured. */
let transporter = null;
let tried = false;

function config() {
    return {
        host: process.env.SMTP_HOST || "",
        port: Number(process.env.SMTP_PORT || 587),
        user: process.env.SMTP_USER || "",
        pass: process.env.SMTP_PASS || "",
        from: process.env.MAIL_FROM || process.env.SMTP_USER || "CraftynMC <no-reply@craftynmc.onrender.com>",
    };
}

function ready() {
    const c = config();
    return !!(c.host && c.user && c.pass);
}

function getTransporter() {
    if (tried) return transporter;
    tried = true;
    if (!ready()) return null;
    const c = config();
    try {
        transporter = nodemailer.createTransport({
            host: c.host,
            port: c.port,
            secure: c.port === 465,
            auth: { user: c.user, pass: c.pass },
        });
    } catch (e) {
        transporter = null;
    }
    return transporter;
}

/**
 * Send the login confirmation code. Returns true when the mail really left,
 * false when SMTP is not set up (the caller then tells the user honestly).
 */
async function sendLoginCode(to, code, username) {
    const t = getTransporter();
    if (!t) {
        console.warn("[mail] SMTP not configured — login code for " + username + " is: " + code);
        return false;
    }

    const c = config();
    const html =
        '<div style="font-family:Arial,Helvetica,sans-serif;background:#0b0518;padding:28px">' +
        '<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:18px;overflow:hidden">' +
        '<div style="background:linear-gradient(135deg,#6d28d9,#0e7490);padding:22px 24px;color:#fff">' +
        '<h2 style="margin:0;font-size:19px">CraftynMC login confirmation</h2>' +
        '<p style="margin:6px 0 0;font-size:13px;opacity:.9">Someone is signing in as ' + username + '</p></div>' +
        '<div style="padding:24px">' +
        '<p style="margin:0 0 14px;font-size:14px;color:#333">Enter this code on the site to finish signing in. It expires in 10 minutes.</p>' +
        '<div style="font-size:32px;font-weight:900;letter-spacing:8px;text-align:center;padding:16px;border-radius:12px;background:#f6f1ff;color:#4c1d95">' + code + "</div>" +
        '<p style="margin:16px 0 0;font-size:12px;color:#777">If this was not you, change your password immediately.</p>' +
        "</div></div></div>";

    try {
        await t.sendMail({
            from: c.from,
            to,
            subject: "CraftynMC login code: " + code,
            text: "Your CraftynMC login code is " + code + ". It expires in 10 minutes.",
            html,
        });
        return true;
    } catch (e) {
        console.warn("[mail] send failed:", e.message);
        return false;
    }
}

module.exports = { sendLoginCode, mailReady: ready };
