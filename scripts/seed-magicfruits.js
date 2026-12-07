#!/usr/bin/env node
/* Put the Magic Fruits resource pack into the store.
   Usage: MONGO_URI='mongodb+srv://...' node scripts/seed-magicfruits.js  */
const mongoose = require("mongoose");
const Asset = require("../src/models/Asset");
const pack = require("../src/data/magicFruits");

const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
if (!uri) {
    console.error("Set MONGO_URI first, e.g. MONGO_URI='mongodb+srv://...' node scripts/seed-magicfruits.js");
    process.exit(1);
}

(async () => {
    await mongoose.connect(uri);

    const existing = await Asset.findOne({ name: pack.name });
    if (existing) {
        Object.assign(existing, pack, { updatedAt: new Date() });
        await existing.save();
        console.log("Updated:", existing.name, "(" + existing._id + ")");
    } else {
        const row = await Asset.create(pack);
        console.log("Created:", row.name, "(" + row._id + ")");
    }

    await mongoose.disconnect();
})();
