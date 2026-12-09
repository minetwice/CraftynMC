const mongoose = require("mongoose");

const CosmeticSchema = new mongoose.Schema(
    {
        cosmeticId: { type: String, required: true },
        name: { type: String, required: true },
        equipped: { type: Boolean, default: false },
        acquiredAt: { type: Date, default: Date.now },
    },
    { _id: false }
);

const UserSchema = new mongoose.Schema(
    {
        username: { type: String, required: true, unique: true, index: true, trim: true },
        uuid: { type: String, required: true, unique: true, index: true },
        passwordHash: { type: String, required: true },

        // Profile customization
        displayName: { type: String, default: null, maxlength: 32 },
        bio: { type: String, default: "", maxlength: 160 },
        description: { type: String, default: "", maxlength: 500 },
        logoPngBase64: { type: String, default: null },

        // Studio: how the profile card looks and where people can find you
        status: { type: String, default: "", maxlength: 60 },
        region: { type: String, default: "", maxlength: 24 },
        favouriteMode: { type: String, default: "", maxlength: 24 },
        accent: { type: String, default: "violet", maxlength: 16 },
        /* profile customisation */
        pronouns: { type: String, default: "", maxlength: 24 },
        favouriteBlock: { type: String, default: "", maxlength: 24 },
        favouriteMob: { type: String, default: "", maxlength: 24 },
        timezone: { type: String, default: "", maxlength: 40 },
        discordTag: { type: String, default: "", maxlength: 40 },
        languages: { type: [String], default: [] },
        lookingFor: { type: [String], default: [] },
        avatarFrame: { type: String, default: "none", maxlength: 16 },
        cardTheme: { type: String, default: "bloom", maxlength: 16 },
        layout: { type: String, default: "hero", maxlength: 12 },
        privacy: {
            followers: { type: Boolean, default: true },
            coins: { type: Boolean, default: true },
            joined: { type: Boolean, default: true },
            activity: { type: Boolean, default: true },
        },
        banner: { type: String, default: "bloom", maxlength: 16 },
        links: {
            youtube: { type: String, default: "", maxlength: 120 },
            discord: { type: String, default: "", maxlength: 60 },
            twitch: { type: String, default: "", maxlength: 120 },
            x: { type: String, default: "", maxlength: 60 },
            github: { type: String, default: "", maxlength: 60 },
            website: { type: String, default: "", maxlength: 160 },
        },
        profileViews: { type: Number, default: 0 },
        featuredProject: {
            name: { type: String, default: "", maxlength: 60 },
            category: { type: String, default: "", maxlength: 20 },
            link: { type: String, default: "", maxlength: 160 },
        },
        notifyPrefs: {
            messages: { type: Boolean, default: true },
            follows: { type: Boolean, default: true },
            coins: { type: Boolean, default: true },
            badges: { type: Boolean, default: true },
        },

        // Skin data
        skinPngBase64: { type: String, default: null },
        skinModel: { type: String, enum: ["classic", "slim"], default: "classic" },
        skinUpdatedAt: { type: Date, default: null },

        capePngBase64: { type: String, default: null },

        cosmetics: { type: [CosmeticSchema], default: [] },

        coins: { type: Number, default: 0 },

        // social — denormalised counters so lists stay fast
        followersCount: { type: Number, default: 0 },
        followingCount: { type: Number, default: 0 },

        // time online during the CURRENT week (reset every Monday by the
        // presence heartbeat, so the weekly board is a real weekly race)
        onlineWeek: { type: Number, default: 0 },
        onlineWeekKey: { type: String, default: "" },
        // the week before — kept so the Monday payout can still read it after
        // everyone's counter has rolled over
        onlineWeekPrev: { type: Number, default: 0 },
        onlineWeekPrevKey: { type: String, default: "" },

        // last time the owner changed their own password
        passwordChangedAt: { type: Date, default: null },

        role: {
            type: String,
            enum: ["user", "moderator", "admin", "superadmin"],
            default: "user",
        },
        permissions: {
            canUploadSkins: { type: Boolean, default: true },
            canUploadCapes: { type: Boolean, default: false },
            canAccessPremiumMods: { type: Boolean, default: false },
            canAccessPremiumPlugins: { type: Boolean, default: false },
            canGiftCoins: { type: Boolean, default: false },
            canBanUsers: { type: Boolean, default: false },
            canEditUsers: { type: Boolean, default: false },
        },

        isBanned: { type: Boolean, default: false },
        bannedAt: { type: Date, default: null },
        bannedBy: { type: String, default: null },
        banReason: { type: String, default: null },
        banExpiresAt: { type: Date, default: null },

        isSuspended: { type: Boolean, default: false },
        suspendedAt: { type: Date, default: null },
        suspendedBy: { type: String, default: null },
        suspendReason: { type: String, default: null },
        suspendExpiresAt: { type: Date, default: null },

        lastLogin: { type: Date, default: null },
        lastSeen: { type: Date, default: null },
        lastSource: { type: String, default: "" }, // "web" | "launcher"
        /* what the launcher reports: sitting in the menu or inside a world */
        gameState: { type: String, default: "" },   // "menu" | "game"
        gameServer: { type: String, default: "", maxlength: 60 },
        gameSince: { type: Date, default: null },
        sessionStart: { type: Date, default: null }, // when the current online session began
        onlineSeconds: { type: Number, default: 0 }, // total time online (web + launcher), for the leaderboard
        lastAdRewardAt: { type: Date, default: null }, // last "watch ad for coins" claim
        adRewardsToday: { type: Number, default: 0 },
        adRewardsDate: { type: String, default: "" }, // YYYY-MM-DD that adRewardsToday belongs to
        adStreak: { type: Number, default: 0 },       // consecutive days with at least one ad
        adStreakDate: { type: String, default: "" },  // last day the streak was extended
        premium: { type: Boolean, default: false },   // bought with coins (badge)
        adFreeUntil: { type: Date, default: null },   // bought with coins (ad-free pass)
        referralCode: { type: String, default: "", index: true },
        referredBy: { type: String, default: "" },
        referralCount: { type: Number, default: 0 },
        streakFreezes: { type: Number, default: 0 }, // bought with coins; saves a missed daily streak
        loginStreak: { type: Number, default: 0 },
        lastDailyReward: { type: Date, default: null },

        activeSessionToken: { type: String, default: null },
        sessionLockedAt: { type: Date, default: null },

        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
    },
    { versionKey: false }
);

UserSchema.pre("save", function (next) {
    this.updatedAt = new Date();
    next();
});

module.exports = mongoose.model("User", UserSchema);
