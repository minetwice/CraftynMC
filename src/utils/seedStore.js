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
        for (const row of rows) {
            const existing = await Asset.findOne({ name: row.name });
            if (existing) {
                Object.assign(existing, row, { updatedAt: new Date() });
                await existing.save();
                console.log("[seed] refreshed store entry: " + row.name);
            } else {
                const created = await Asset.create(row);
                console.log("[seed] created store entry: " + row.name + " (" + created._id + ")");
            }
        }
    } catch (e) {
        console.warn("[seed] could not seed the store:", e.message);
    }
}

module.exports = { seedStore };
