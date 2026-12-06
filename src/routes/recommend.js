const express = require("express");
const Asset = require("../models/Asset");
const User = require("../models/User");

const router = express.Router();

/* ------------------------------------------------------------------
   Ranking algorithm ("Craftyn score")
   score = (downloads * 1.0 + views * 0.35 + ratingAvg * 12 + reviews * 2)
           * freshness
   freshness = 1 / (1 + ageInDays / 21)^1.35      (Hacker-News style decay)
   New uploads get a fair chance, old-but-loved projects stay visible,
   and pure view-farming cannot beat real downloads.
   ------------------------------------------------------------------ */
const W_DOWNLOAD = 1.0;
const W_VIEW = 0.35;
const W_RATING = 12;
const W_REVIEW = 2;
const HALF_LIFE_DAYS = 21;
const GRAVITY = 1.35;

function freshness(createdAt, now) {
    const ageDays = Math.max(0, (now - new Date(createdAt || now).getTime()) / 86400000);
    return 1 / Math.pow(1 + ageDays / HALF_LIFE_DAYS, GRAVITY);
}

function scoreOf(a, now) {
    const base =
        (a.downloadsCount || 0) * W_DOWNLOAD +
        (a.views || 0) * W_VIEW +
        (a.ratingAvg || 0) * W_RATING +
        (a.ratingCount || 0) * W_REVIEW;
    const s = base * freshness(a.createdAt, now);
    return Math.round(s * 100) / 100;
}

function shape(a, now) {
    return {
        id: String(a._id),
        name: a.name,
        category: a.category,
        version: a.version,
        description: a.description,
        iconUrl: a.iconUrl || "",
        previewUrl: a.previewUrl || "",
        downloads: a.downloadsCount || 0,
        views: a.views || 0,
        rating: Math.round((a.ratingAvg || 0) * 10) / 10,
        reviews: a.ratingCount || 0,
        coinCost: a.coinCost || 0,
        createdAt: a.createdAt,
        score: scoreOf(a, now),
    };
}

// GET /api/trending?limit=8&category=mods
router.get("/api/trending", async (req, res) => {
    try {
        const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 8));
        const filter = {};
        if (req.query.category) filter.category = String(req.query.category);

        const assets = await Asset.find(filter)
            .select("name category version description iconUrl previewUrl downloadsCount views ratingAvg ratingCount coinCost createdAt")
            .lean();

        const now = Date.now();
        const ranked = assets.map((a) => shape(a, now)).sort((x, y) => y.score - x.score);

        res.json({ algorithm: "craftyn-score", weights: { download: W_DOWNLOAD, view: W_VIEW, rating: W_RATING, review: W_REVIEW, halfLifeDays: HALF_LIFE_DAYS, gravity: GRAVITY }, count: ranked.length, items: ranked.slice(0, limit) });
    } catch (err) {
        res.status(500).json({ error: "Failed to rank assets." });
    }
});

// GET /api/recommended?limit=6 — same score, but one per category first so the
// list is not six shaders in a row.
router.get("/api/recommended", async (req, res) => {
    try {
        const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 6));
        const assets = await Asset.find({})
            .select("name category version description iconUrl previewUrl downloadsCount views ratingAvg ratingCount coinCost createdAt")
            .lean();

        const now = Date.now();
        const ranked = assets.map((a) => shape(a, now)).sort((x, y) => y.score - x.score);

        const seen = {};
        const picked = [];
        ranked.forEach((a) => {
            if (picked.length >= limit) return;
            if (seen[a.category]) return;
            seen[a.category] = true;
            picked.push(a);
        });
        ranked.forEach((a) => {
            if (picked.length >= limit) return;
            if (picked.indexOf(a) === -1) picked.push(a);
        });

        res.json({ items: picked.slice(0, limit) });
    } catch (err) {
        res.status(500).json({ error: "Failed to build recommendations." });
    }
});

// GET /api/stats/algorithm — a tiny self-check: the score of the top 5.
router.get("/api/stats/algorithm", async (req, res) => {
    try {
        const assets = await Asset.find({}).select("name downloadsCount views ratingAvg ratingCount createdAt").lean();
        const now = Date.now();
        const rows = assets.map((a) => ({ name: a.name, score: scoreOf(a, now) })).sort((x, y) => y.score - x.score).slice(0, 5);
        res.json({ weights: { W_DOWNLOAD, W_VIEW, W_RATING, W_REVIEW, HALF_LIFE_DAYS, GRAVITY }, top: rows });
    } catch (err) {
        res.status(500).json({ error: "Failed." });
    }
});

module.exports = router;
module.exports.scoreOf = scoreOf;
