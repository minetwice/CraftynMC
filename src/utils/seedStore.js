const Asset = require("../models/Asset");
const magicFruits = require("../data/magicFruits");

/**
 * Put the bundled projects into the store on boot, so they show up in their
 * category exactly like any other upload. Safe to run every start: an existing
 * row is refreshed, never duplicated.
 */
async function seedStore() {
    try {
        const rows = [magicFruits];

        /* a pack points at its plugin: find it once and remember the id */
        for (const row of rows) {
            if (row.relatedName && !row.relatedAsset) {
                const cats = row.relatedCategories || ["plugins"];
                const hit = await Asset.findOne({
                    category: { $in: cats },
                    name: new RegExp(row.relatedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
                }).select("_id name").lean();
                if (hit) {
                    row.relatedAsset = String(hit._id);
                    row.relatedName = hit.name;
                    console.log("[seed] linked " + row.name + " -> " + hit.name);
                } else {
                    console.log("[seed] no plugin found for " + row.name + " (looked for " + row.relatedName + ")");
                }
            }
        }

        for (const row of rows) {
            const existing = await Asset.findOne({ name: row.name });

            /* $set every field: Object.assign on a doc can leave subdocument
               arrays (like socials) behind from the previous shape */
            const payload = Object.assign({}, row, { updatedAt: new Date() });

            if (existing) {
                await Asset.updateOne({ _id: existing._id }, { $set: payload });
                console.log("[seed] refreshed store entry: " + row.name + " (socials: " + (row.socials || []).length + ")");
            } else {
                const created = await Asset.create(payload);
                console.log("[seed] created store entry: " + row.name + " (" + created._id + ", socials: " + (row.socials || []).length + ")");
            }
        }
    } catch (e) {
        console.warn("[seed] could not seed the store:", e.message);
    }
}

module.exports = { seedStore };
