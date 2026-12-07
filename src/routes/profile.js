const express = require("express");
const multer = require("multer");

const User = require("../models/User");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();
router.use(express.json());

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 512 * 1024 },
});

function isPng(buffer) {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return buffer.length > 8 && buffer.subarray(0, 8).equals(sig);
}


/* Badges are derived from real data — nothing is invented. */
function badgesFor(user) {
    const out = [];
    const joined = user.createdAt ? new Date(user.createdAt).getTime() : Date.now();
    const earlyCut = new Date("2026-12-15T00:00:00Z").getTime();

    if (joined < earlyCut) out.push({ id: "early", label: "Early player", icon: "fa-seedling" });
    if (user.premium) out.push({ id: "premium", label: "Premium", icon: "fa-star" });
    if (user.role === "admin" || user.role === "superadmin") out.push({ id: "staff", label: "Staff", icon: "fa-shield-halved" });
    else if (user.role === "moderator") out.push({ id: "mod", label: "Moderator", icon: "fa-gavel" });
    if ((user.coins || 0) >= 10000) out.push({ id: "rich", label: "10k club", icon: "fa-coins" });
    if ((user.profileViews || 0) >= 100) out.push({ id: "popular", label: "Popular", icon: "fa-fire" });
    if ((user.cosmetics || []).length >= 3) out.push({ id: "collector", label: "Collector", icon: "fa-gem" });
    if ((user.onlineSeconds || 0) >= 36000) out.push({ id: "grinder", label: "10h online", icon: "fa-clock" });
    return out;
}

function profilePayload(user) {
    return {
        username: user.username,
        uuid: user.uuid,
        displayName: user.displayName || user.username,
        bio: user.bio || "",
        description: user.description || "",
        coins: user.coins,
        role: user.role,
        skinModel: user.skinModel || "classic",
        hasSkin: !!user.skinPngBase64,
        hasLogo: !!user.logoPngBase64,
        hasCape: !!user.capePngBase64,
        logoUrl: user.logoPngBase64 ? `/logos/${user.uuid}.png` : null,
        skinUrl: user.skinPngBase64 ? `/skins/${user.uuid}.png` : null,
        headUrl: user.skinPngBase64 ? `/skins/${user.uuid}_head.png` : null,
        capeUrl: user.capePngBase64 ? `/skins/${user.uuid}_cape.png` : null,
        createdAt: user.createdAt,

        // studio fields
        status: user.status || "",
        region: user.region || "",
        favouriteMode: user.favouriteMode || "",
        accent: user.accent || "violet",
        banner: user.banner || "bloom",
        pronouns: user.pronouns || "",
        favouriteBlock: user.favouriteBlock || "",
        favouriteMob: user.favouriteMob || "",
        timezone: user.timezone || "",
        discordTag: user.discordTag || "",
        languages: user.languages || [],
        lookingFor: user.lookingFor || [],
        avatarFrame: user.avatarFrame || "none",
        cardTheme: user.cardTheme || "bloom",
        layout: user.layout || "hero",
        privacy: {
            followers: !(user.privacy && user.privacy.followers === false),
            coins: !(user.privacy && user.privacy.coins === false),
            joined: !(user.privacy && user.privacy.joined === false),
            activity: !(user.privacy && user.privacy.activity === false),
        },
        links: {
            youtube: (user.links && user.links.youtube) || "",
            discord: (user.links && user.links.discord) || "",
            twitch: (user.links && user.links.twitch) || "",
            x: (user.links && user.links.x) || "",
            github: (user.links && user.links.github) || "",
            website: (user.links && user.links.website) || "",
        },
        profileViews: user.profileViews || 0,
        badges: badgesFor(user),
        featuredProject: {
            name: (user.featuredProject && user.featuredProject.name) || "",
            category: (user.featuredProject && user.featuredProject.category) || "",
            link: (user.featuredProject && user.featuredProject.link) || "",
        },
        notifyPrefs: {
            messages: !(user.notifyPrefs && user.notifyPrefs.messages === false),
            follows: !(user.notifyPrefs && user.notifyPrefs.follows === false),
            coins: !(user.notifyPrefs && user.notifyPrefs.coins === false),
            badges: !(user.notifyPrefs && user.notifyPrefs.badges === false),
        },
        cosmetics: (user.cosmetics || []).filter((c) => c && c.equipped).map((c) => c.id),
        premium: !!user.premium,
    };
}

const ACCENTS = ["violet", "cyan", "lime", "pink", "amber", "indigo"];
const BANNERS = ["bloom", "aurora", "sunset", "mint", "midnight"];

function cleanLink(v, max) {
    const out = String(v == null ? "" : v).trim().slice(0, max);
    if (!out) return "";
    // only allow http(s) links, otherwise keep the bare handle
    if (/^https?:\/\//i.test(out)) return out;
    return out.replace(/[<>"']/g, "");
}

// Get own profile
router.get("/api/profile", requireAuth, async (req, res) => {
    res.json({ profile: profilePayload(req.user) });
});

// Public profile by username
router.get("/api/profile/:username", async (req, res) => {
    const user = await User.findOne({ username: new RegExp("^" + String(req.params.username).replace(/[^A-Za-z0-9_]/g, "") + "$", "i") }).select(
        "-passwordHash -activeSessionToken"
    );
    if (!user) return res.status(404).json({ error: "User not found" });

    // fire-and-forget view counter, never blocks the response
    User.updateOne({ _id: user._id }, { $inc: { profileViews: 1 } }).catch(() => {});

    res.json({ profile: profilePayload(user) });
});

// Update profile text fields
router.put("/api/profile", requireAuth, async (req, res) => {
    const { displayName, bio, description } = req.body || {};

    if (displayName !== undefined) {
        const name = String(displayName).trim().slice(0, 32);
        if (name.length > 0 && name.length < 2) {
            return res.status(400).json({ error: "Display name must be at least 2 characters." });
        }
        req.user.displayName = name || null;
    }

    if (bio !== undefined) {
        req.user.bio = String(bio).slice(0, 160);
    }

    if (description !== undefined) {
        req.user.description = String(description).slice(0, 500);
    }

    const { status, region, favouriteMode, accent, banner, links } = req.body || {};

    if (status !== undefined) req.user.status = String(status).slice(0, 60);
    if (region !== undefined) req.user.region = String(region).slice(0, 24);
    if (favouriteMode !== undefined) req.user.favouriteMode = String(favouriteMode).slice(0, 24);

    if (accent !== undefined) {
        const a = String(accent).toLowerCase();
        req.user.accent = ACCENTS.indexOf(a) !== -1 ? a : "violet";
    }
    if (banner !== undefined) {
        const b = String(banner).toLowerCase();
        req.user.banner = BANNERS.indexOf(b) !== -1 ? b : "bloom";
    }

    if (links && typeof links === "object") {
        const cur = req.user.links || {};
        req.user.links = {
            youtube: cleanLink(links.youtube !== undefined ? links.youtube : cur.youtube, 120),
            discord: cleanLink(links.discord !== undefined ? links.discord : cur.discord, 60),
            twitch: cleanLink(links.twitch !== undefined ? links.twitch : cur.twitch, 120),
            x: cleanLink(links.x !== undefined ? links.x : cur.x, 60),
            github: cleanLink(links.github !== undefined ? links.github : cur.github, 60),
            website: cleanLink(links.website !== undefined ? links.website : cur.website, 160),
        };
    }

    const body = req.body || {};

    /* profile customisation block */
    const clean = function (v, n) { return String(v == null ? "" : v).slice(0, n); };
    const list = function (v, n) { return Array.isArray(v) ? v.slice(0, n).map(function (x) { return String(x).slice(0, 24); }) : []; };

    if (body.pronouns !== undefined) req.user.pronouns = clean(body.pronouns, 24);
    if (body.favouriteBlock !== undefined) req.user.favouriteBlock = clean(body.favouriteBlock, 24);
    if (body.favouriteMob !== undefined) req.user.favouriteMob = clean(body.favouriteMob, 24);
    if (body.timezone !== undefined) req.user.timezone = clean(body.timezone, 40);
    if (body.discordTag !== undefined) req.user.discordTag = clean(body.discordTag, 40);
    if (body.languages !== undefined) req.user.languages = list(body.languages, 5);
    if (body.lookingFor !== undefined) req.user.lookingFor = list(body.lookingFor, 6);
    if (body.avatarFrame !== undefined) req.user.avatarFrame = clean(body.avatarFrame, 16) || "none";
    if (body.cardTheme !== undefined) req.user.cardTheme = clean(body.cardTheme, 16) || "bloom";
    if (body.layout !== undefined) req.user.layout = clean(body.layout, 12) === "compact" ? "compact" : "hero";
    if (body.privacy && typeof body.privacy === "object") {
        req.user.privacy = {
            followers: body.privacy.followers !== false,
            coins: body.privacy.coins !== false,
            joined: body.privacy.joined !== false,
            activity: body.privacy.activity !== false,
        };
    }

    const { featuredProject, notifyPrefs } = body;

    if (featuredProject && typeof featuredProject === "object") {
        req.user.featuredProject = {
            name: String(featuredProject.name || "").slice(0, 60),
            category: String(featuredProject.category || "").slice(0, 20),
            link: cleanLink(featuredProject.link, 160),
        };
    }

    if (notifyPrefs && typeof notifyPrefs === "object") {
        req.user.notifyPrefs = {
            messages: notifyPrefs.messages !== false,
            follows: notifyPrefs.follows !== false,
            coins: notifyPrefs.coins !== false,
            badges: notifyPrefs.badges !== false,
        };
    }

    await req.user.save();
    res.json({ success: true, profile: profilePayload(req.user) });
});

// Upload logo / avatar (PNG)
router.post("/api/profile/logo", requireAuth, upload.single("logo"), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded under field name 'logo'." });
    if (!isPng(req.file.buffer)) return res.status(400).json({ error: "File must be a valid PNG." });

    req.user.logoPngBase64 = req.file.buffer.toString("base64");
    await req.user.save();

    res.json({
        success: true,
        logoUrl: `/logos/${req.user.uuid}.png`,
        profile: profilePayload(req.user),
    });
});

// Remove logo
router.delete("/api/profile/logo", requireAuth, async (req, res) => {
    req.user.logoPngBase64 = null;
    await req.user.save();
    res.json({ success: true, profile: profilePayload(req.user) });
});

// Serve logo PNG publicly
router.get("/logos/:file", async (req, res) => {
    const uuid = req.params.file.replace(/\.png$/, "");
    const user = await User.findOne({ uuid });
    if (!user || !user.logoPngBase64) return res.status(404).end();

    res.set("Content-Type", "image/png");
    res.set("Cache-Control", "public, max-age=60");
    res.send(Buffer.from(user.logoPngBase64, "base64"));
});

module.exports = router;
