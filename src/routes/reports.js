const express = require("express");
const Report = require("../models/Report");
const { requireAuth } = require("../middleware/requireAuth");
const { notify } = require("../utils/notify");

const router = express.Router();
router.use(express.json());

/* a player reports something */
router.post("/api/report", requireAuth, async (req, res) => {
    try {
        const { targetType, targetId, targetName, reason, details } = req.body || {};
        if (!["asset", "player", "review"].includes(targetType)) {
            return res.status(400).json({ error: "Unknown report type." });
        }
        const why = String(reason || "").trim().slice(0, 60);
        if (!why) return res.status(400).json({ error: "Pick a reason." });

        const row = await Report.create({
            targetType,
            targetId: String(targetId || "").slice(0, 60),
            targetName: String(targetName || "").slice(0, 80),
            reason: why,
            details: String(details || "").slice(0, 800),
            reporter: req.user.username,
        });

        res.json({ success: true, id: String(row._id) });
    } catch (e) {
        res.status(500).json({ error: "Could not send the report." });
    }
});

module.exports = router;
