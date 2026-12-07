const express = require("express");
const { questBoard, claimQuest } = require("../utils/quests");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();

router.get("/api/quests", requireAuth, async (req, res) => {
    try {
        res.json({ quests: await questBoard(req.user.username) });
    } catch (e) {
        res.status(500).json({ error: "Could not load quests." });
    }
});

router.post("/api/quests/:id/claim", requireAuth, async (req, res) => {
    try {
        const out = await claimQuest(req.user.username, req.params.id);
        if (!out.ok) return res.status(400).json({ error: out.error });
        res.json({ success: true, coins: out.coins, balance: out.balance });
    } catch (e) {
        res.status(500).json({ error: "Could not claim the quest." });
    }
});

module.exports = router;
