const Quest = require("../models/Quest");
const User = require("../models/User");
const CoinTransaction = require("../models/CoinTransaction");

/* The three dailies. `kind` is what the action reports. */
const QUESTS = [
    { id: "download3", kind: "download", goal: 3, coins: 30, title: "Download 3 projects", icon: "fa-download" },
    { id: "review1", kind: "review", goal: 1, coins: 20, title: "Leave one review", icon: "fa-star" },
    { id: "chat5", kind: "message", goal: 5, coins: 15, title: "Send 5 messages", icon: "fa-comment" },
];

function today() {
    /* IST day key so the reset happens at midnight for the players */
    const now = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
    return now.toISOString().slice(0, 10);
}

/** Count one action towards today's quests. Never throws. */
async function bumpQuest(username, kind) {
    try {
        if (!username) return;
        const quests = QUESTS.filter((q) => q.kind === kind);
        for (const q of quests) {
            await Quest.updateOne(
                { username, day: today(), questId: q.id },
                { $inc: { progress: 1 }, $setOnInsert: { claimed: false } },
                { upsert: true }
            );
        }
    } catch (e) { /* a quest must never break the action */ }
}

async function questBoard(username) {
    const day = today();
    const rows = await Quest.find({ username, day }).lean();
    const byId = {};
    rows.forEach((r) => { byId[r.questId] = r; });

    return QUESTS.map((q) => {
        const row = byId[q.id];
        const progress = Math.min(q.goal, row ? row.progress : 0);
        return {
            id: q.id,
            title: q.title,
            icon: q.icon,
            goal: q.goal,
            coins: q.coins,
            progress,
            done: progress >= q.goal,
            claimed: !!(row && row.claimed),
        };
    });
}

async function claimQuest(username, questId) {
    const def = QUESTS.find((q) => q.id === questId);
    if (!def) return { ok: false, error: "Unknown quest." };

    const day = today();
    const row = await Quest.findOne({ username, day, questId });
    if (!row || row.progress < def.goal) return { ok: false, error: "Quest is not finished yet." };
    if (row.claimed) return { ok: false, error: "Already claimed." };

    row.claimed = true;
    await row.save();

    const user = await User.findOne({ username });
    if (!user) return { ok: false, error: "Account not found." };

    user.coins = (user.coins || 0) + def.coins;
    await user.save();
    await CoinTransaction.create({
        userId: user._id,
        amount: def.coins,
        reason: "quest:" + def.id,
        balanceAfter: user.coins,
    }).catch(() => {});

    return { ok: true, coins: def.coins, balance: user.coins };
}

module.exports = { QUESTS, bumpQuest, questBoard, claimQuest, today };
