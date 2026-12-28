const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Asset = require("../models/Asset");
const { bumpQuest } = require("../utils/quests");
const { requireAuth } = require("../middleware/requireAuth");

const router = express.Router();
router.use(express.json());

// Set up local fallback directory for zero-cost uploads
const UPLOADS_DIR = path.join(__dirname, "..", "..", "public", "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Simple disk-storage for robust, cost-free local uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOADS_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        cb(null, file.fieldname + "-" + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max file size
});

// Admin check helper
const isAdmin = (req, res, next) => {
    if (req.user && (req.user.role === "admin" || req.user.role === "superadmin")) {
        return next();
    }
    return res.status(403).json({ error: "Access denied. Admin role required." });
};

// Normalises a field that may arrive as an array or a comma-separated string.
function parseList(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
    if (typeof value === "string") return value.split(",").map((v) => v.trim()).filter(Boolean);
    return [];
}

// "Label|https://url" rows (one per line or comma separated) -> ["Label|https://url"]
function parseLinks(value) {
    let rows = [];
    if (Array.isArray(value)) rows = value;
    else if (typeof value === "string") rows = value.split(/\r?\n|,/);
    else return [];
    return rows
        .map((r) => String(r).trim())
        .filter((r) => r.indexOf("|") !== -1)
        .map((r) => {
            const i = r.indexOf("|");
            const label = r.slice(0, i).trim().slice(0, 40);
            const url = r.slice(i + 1).trim().slice(0, 300);
            return label && /^https?:\/\//i.test(url) ? label + "|" + url : "";
        })
        .filter(Boolean)
        .slice(0, 8);
}

// Turns a Google Drive share link into a direct-download link.
// Google Drive refuses to stream any file over ~100 MB straight away: it answers
// with an HTML "can't scan this file for viruses" page that carries a one-time
// confirm token. Users saw that page and thought the file was dangerous.
//
// So we resolve the token HERE, on the server, and hand the browser the final URL
// (…&confirm=…&uuid=…). The browser then downloads straight from Google — no
// warning page, and no bandwidth through us.
const driveConfirmCache = new Map();

async function resolveDriveDownload(url) {
    if (!url || url.indexOf("drive.google.com") === -1) return url;
    const m = url.match(/[?&]id=([a-zA-Z0-9_-]+)/) || url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (!m) return url;
    const id = m[1];

    const hit = driveConfirmCache.get(id);
    if (hit && hit.until > Date.now()) return hit.url;

    const base = "https://drive.google.com/uc?export=download&id=" + id;
    const fallback = driveDirect(url) || base;

    try {
        const r = await fetch(base, {
            redirect: "follow",
            headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
        });
        const ct = String(r.headers.get("content-type") || "");

        // Small file: Google is already streaming it, the plain URL works.
        if (ct.indexOf("text/html") === -1) {
            driveConfirmCache.set(id, { url: base, until: Date.now() + 6 * 3600 * 1000 });
            return base;
        }

        const html = await r.text();
        const confirm = (html.match(/name="confirm"\s+value="([^"]+)"/i) || html.match(/[?&]confirm=([0-9A-Za-z_-]+)/)) || [];
        const uuid = (html.match(/name="uuid"\s+value="([^"]+)"/i) || html.match(/[?&]uuid=([0-9A-Za-z_-]+)/)) || [];

        let out = base;
        if (confirm[1]) out += "&confirm=" + confirm[1];
        if (uuid[1]) out += "&uuid=" + uuid[1];

        if (confirm[1] || uuid[1]) {
            // These tokens are short-lived — do not hold on to them for long.
            driveConfirmCache.set(id, { url: out, until: Date.now() + 3 * 3600 * 1000 });
            return out;
        }
        return fallback;
    } catch (e) {
        return fallback;
    }
}

function driveDirect(url) {
    if (!url) return "";
    const m1 = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    const id = m1 ? m1[1] : (m2 ? m2[1] : "");
    if (!id) return url;
    return "https://drive.google.com/uc?export=download&id=" + id;
}

// Direct link for embedding a Drive image inside an <img> tag.
function driveImage(url) {
    if (!url) return "";
    const m1 = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const m2 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    const m3 = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    const id = m1 ? m1[1] : (m2 ? m2[1] : (m3 ? m3[1] : ""));
    if (!id) return url;
    return "https://lh3.googleusercontent.com/d/" + id;
}

// 1. Get all assets (public)
router.get("/api/assets", async (req, res) => {
    try {
        const { category } = req.query;
        const filter = category ? { category } : {};
        const assets = await Asset.find(filter).sort({ createdAt: -1 });
        res.json({ assets });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch assets" });
    }
});

// 1a. Public counters — real numbers straight from the database.
// Used by the dashboard tiles and the landing page, so nothing is invented.
router.get("/api/stats", async (req, res) => {
    try {
        const rows = await Asset.aggregate([{ $group: { _id: "$category", n: { $sum: 1 } } }]);
        const counts = { mods: 0, plugins: 0, resources: 0, shaders: 0, cosmetics: 0, capes: 0, launcher: 0 };
        rows.forEach((r) => {
            if (Object.prototype.hasOwnProperty.call(counts, r._id)) counts[r._id] = r.n;
        });
        const dl = await Asset.aggregate([{ $group: { _id: null, total: { $sum: "$downloadsCount" } } }]);
        res.json({
            counts,
            totalAssets: rows.reduce((a, r) => a + r.n, 0),
            totalDownloads: (dl[0] && dl[0].total) || 0,
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to count assets" });
    }
});

// 1a2. One project with everything the detail dashboard needs (public)
router.get("/api/assets/:id", async (req, res) => {
    try {
        const asset = await Asset.findById(req.params.id).lean();
        if (!asset) return res.status(404).json({ error: "Project not found" });

        // fire-and-forget view counter
        Asset.updateOne({ _id: asset._id }, { $inc: { views: 1 } }).catch(() => {});

        const related = await Asset.find({ category: asset.category, _id: { $ne: asset._id } })
            .select("name category version iconUrl previewUrl downloadsCount ratingAvg coinCost")
            .sort({ downloadsCount: -1 })
            .limit(4)
            .lean();

        res.json({ asset, related });
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch the project" });
    }
});

// 1b. Count a project view (public)
router.post("/api/assets/:id/view", async (req, res) => {
    try {
        const asset = await Asset.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true });
        if (!asset) return res.status(404).json({ error: "Asset not found." });
        res.json({ success: true, views: asset.views || 0 });
    } catch (err) {
        res.status(500).json({ error: "Failed to count view." });
    }
});

const assetFieldsUpload = upload.fields([
    { name: "file", maxCount: 1 },
    { name: "icon", maxCount: 1 },
    { name: "preview", maxCount: 1 },
]);

// 2. Add an asset (Admin-only)
router.post("/admin/assets", requireAuth, isAdmin, assetFieldsUpload, async (req, res) => {
    try {
        const { name, description, lore, category, version, supportedVersions, loaders, coinCost, driveUrl, iconUrl: bodyIconUrl, previewUrl: bodyPreviewUrl, licence, environment, links } = req.body;

        if (!name || !category) {
            return res.status(400).json({ error: "Name and Category are required." });
        }

        if (!["mods", "plugins", "resources", "shaders", "capes", "cosmetics", "launcher"].includes(category)) {
            return res.status(400).json({ error: "Invalid category." });
        }

        const files = req.files || {};
        const assetFile = files.file ? files.file[0] : null;
        const iconFile = files.icon ? files.icon[0] : null;
        const previewFile = files.preview ? files.preview[0] : null;

        const storedDrive = (driveUrl || "").trim();

        if (!assetFile && !storedDrive && !["capes", "cosmetics"].includes(category)) {
            return res.status(400).json({ error: "Upload a file or paste a Google Drive link." });
        }

        const downloadUrl = storedDrive
            ? driveDirect(storedDrive)
            : (assetFile ? `/uploads/${assetFile.filename}` : (iconFile ? `/uploads/${iconFile.filename}` : ""));
        const iconUrl = iconFile ? `/uploads/${iconFile.filename}` : driveImage(bodyIconUrl);
        const previewUrl = previewFile ? `/uploads/${previewFile.filename}` : driveImage(bodyPreviewUrl);

        let parsedVersions = ["1.20.1", "1.20.4", "1.19.4"];
        if (supportedVersions) {
            const list = parseList(supportedVersions);
            if (list.length) parsedVersions = list;
        }

        const parsedLoaders = parseList(loaders);

        const asset = await Asset.create({
            name,
            description: description || "",
            lore: lore || "",
            category,
            version: version || "1.0.0",
            supportedVersions: parsedVersions,
            loaders: parsedLoaders,
            driveUrl: storedDrive,
            downloadUrl,
            iconUrl,
            previewUrl,
            fileSize: assetFile ? assetFile.size : 0,
            coinCost: parseInt(coinCost) || 0,
            licence: String(licence || "").slice(0, 60),
            environment: String(environment || "").slice(0, 12),
            links: parseLinks(links),
            uploadedBy: req.user.username,
        });

        res.status(201).json({ success: true, asset });
    } catch (err) {
        console.error("[asset-upload]", err);
        res.status(500).json({ error: "Internal server error during asset creation." });
    }
});

// 3. Update an asset (Admin-only)
router.put("/admin/assets/:id", requireAuth, isAdmin, assetFieldsUpload, async (req, res) => {
    try {
        const asset = await Asset.findById(req.params.id);
        if (!asset) {
            return res.status(404).json({ error: "Asset not found." });
        }

        const { name, description, lore, category, version, supportedVersions, loaders, coinCost, driveUrl, iconUrl: bodyIconUrl, previewUrl: bodyPreviewUrl, licence, environment, links } = req.body;

        if (category && !["mods", "plugins", "resources", "shaders", "capes", "cosmetics", "launcher"].includes(category)) {
            return res.status(400).json({ error: "Invalid category." });
        }

        const files = req.files || {};
        const assetFile = files.file ? files.file[0] : null;
        const iconFile = files.icon ? files.icon[0] : null;
        const previewFile = files.preview ? files.preview[0] : null;

        if (name != null && String(name).trim()) asset.name = String(name).trim();
        if (description != null) asset.description = String(description);
        if (lore != null) asset.lore = String(lore);
        if (category) asset.category = category;
        if (version != null && String(version).trim()) asset.version = String(version).trim();
        if (supportedVersions != null) {
            const list = parseList(supportedVersions);
            if (list.length) asset.supportedVersions = list;
        }
        if (loaders != null) asset.loaders = parseList(loaders);
        if (coinCost != null && coinCost !== "") asset.coinCost = parseInt(coinCost) || 0;
        if (licence != null) asset.licence = String(licence).slice(0, 60);
        if (environment != null) asset.environment = String(environment).slice(0, 12);
        if (links != null) asset.links = parseLinks(links);

        if (driveUrl != null) {
            const storedDrive = String(driveUrl).trim();
            asset.driveUrl = storedDrive;
            if (storedDrive && !assetFile) asset.downloadUrl = driveDirect(storedDrive);
        }
        if (assetFile) {
            asset.downloadUrl = `/uploads/${assetFile.filename}`;
            asset.fileSize = assetFile.size;
        }
        if (bodyIconUrl != null) asset.iconUrl = driveImage(String(bodyIconUrl).trim());
        if (bodyPreviewUrl != null) asset.previewUrl = driveImage(String(bodyPreviewUrl).trim());
        if (iconFile) asset.iconUrl = `/uploads/${iconFile.filename}`;
        if (previewFile) asset.previewUrl = `/uploads/${previewFile.filename}`;

        asset.updatedAt = new Date();
        await asset.save();

        res.json({ success: true, asset });
    } catch (err) {
        console.error("[asset-update]", err);
        res.status(500).json({ error: "Internal server error during asset update." });
    }
});

// 4. Delete an asset (Admin-only)
router.delete("/admin/assets/:id", requireAuth, isAdmin, async (req, res) => {
    try {
        const asset = await Asset.findById(req.params.id);
        if (!asset) {
            return res.status(404).json({ error: "Asset not found." });
        }

        // Clean up locally stored file
        if (asset.downloadUrl.startsWith("/uploads/")) {
            const filename = asset.downloadUrl.replace("/uploads/", "");
            const filePath = path.join(UPLOADS_DIR, filename);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        await Asset.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Asset deleted successfully." });
    } catch (err) {
        console.error("[asset-delete]", err);
        res.status(500).json({ error: "Failed to delete asset." });
    }
});

// 4. Download/Purchase asset endpoint for users
// A signed-out visitor may still download free assets: only paid ones need login.
router.post("/api/assets/:id/download", async (req, res) => {
    try {
        /* optional auth: read the bearer token if one is present */
        req.user = null;
        const header = req.headers.authorization || "";
        const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
        if (bearer) {
            try {
                const payload = jwt.verify(bearer, process.env.JWT_SECRET);
                const u = await User.findById(payload.userId);
                if (u) req.user = u;
            } catch (e) { /* treated as a guest */ }
        }

        const asset = await Asset.findById(req.params.id);
        if (!asset) {
            return res.status(404).json({ error: "Asset not found." });
        }

        // Check if there is a coin cost
        if (asset.coinCost > 0) {
            if (!req.user) {
                return res.status(401).json({ error: "Create a free account to get this paid item." });
            }
            if (req.user.coins < asset.coinCost) {
                return res.status(402).json({ error: "Insufficient coins to purchase this asset." });
            }

            // Deduct coins from user balance
            req.user.coins -= asset.coinCost;
            await req.user.save();
        }

        asset.downloadsCount = (asset.downloadsCount || 0) + 1;
        await asset.save();
        if (req.user) bumpQuest(req.user.username, "download");

        // Hand over a URL that downloads immediately — no Drive warning page.
        let downloadUrl = asset.downloadUrl;

        /* the launcher APK lives on MediaFire (storage only): when
           LAUNCHER_DOWNLOAD_URL is set it wins over whatever is in the DB */
        const launcherMirror = String(process.env.LAUNCHER_DOWNLOAD_URL || "https://www.mediafire.com/file/0wp3ghuogm2pr38/FearLauncherV1.apk/file").trim();
        if (asset.category === "launcher") {
            /* the APK is stored on MediaFire — never touch a Drive link for it */
            downloadUrl = launcherMirror || asset.downloadUrl;
        } else {
            try { downloadUrl = await resolveDriveDownload(asset.downloadUrl); } catch (e) { /* keep the raw link */ }
        }

        res.json({ success: true, downloadUrl: downloadUrl, downloadsCount: asset.downloadsCount, userCoins: req.user ? req.user.coins : null });
    } catch (err) {
        console.error("[asset-purchase]", err);
        res.status(500).json({ error: "Failed to process download request." });
    }
});

/* GET /api/launcher/download — where the launcher button should send people */
router.get("/api/launcher/download", async (req, res) => {
    try {
        const mirror = String(process.env.LAUNCHER_DOWNLOAD_URL || "https://www.mediafire.com/file/0wp3ghuogm2pr38/FearLauncherV1.apk/file").trim();
        if (mirror) return res.json({ url: mirror, source: "mirror" });

        const latest = await Asset.findOne({ category: "launcher" }).sort({ createdAt: -1 }).lean();
        if (!latest || !latest.downloadUrl) {
            return res.status(404).json({ error: "No launcher build published yet." });
        }
        res.json({ url: latest.downloadUrl, source: "store", version: latest.version || "" });
    } catch (e) {
        res.status(500).json({ error: "Could not resolve the launcher download." });
    }
});

module.exports = router;
