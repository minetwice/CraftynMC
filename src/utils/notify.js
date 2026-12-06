const Notification = require("../models/Notification");

/**
 * Drop a notification in someone's bell. Never throws — a failed notification
 * must never break the action that caused it (following, reviewing, ...).
 */
const User = require("../models/User");

/* type -> preference key on the user document */
const PREF_FOR = { follow: "follows", message: "messages", coins: "coins", badge: "badges" };

async function notify(user, type, title, body, link) {
    try {
        if (!user || !title) return null;

        /* a player can switch a whole category off */
        const prefKey = PREF_FOR[String(type || "").toLowerCase()];
        if (prefKey) {
            const u = await User.findOne({ username: new RegExp("^" + String(user) + "$", "i") }).select("notifyPrefs").lean();
            if (u && u.notifyPrefs && u.notifyPrefs[prefKey] === false) return null;
        }
        return await Notification.create({
            user: String(user),
            type: type || "system",
            title: String(title).slice(0, 120),
            body: String(body || "").slice(0, 300),
            link: String(link || "").slice(0, 200),
        });
    } catch (e) {
        return null;
    }
}

module.exports = { notify };
