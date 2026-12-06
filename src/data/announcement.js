/* The "we are live" announcement. Bump `id` to show it again to everyone. */
module.exports = {
    id: "live-2026-12-07",
    version: "v1.0",
    date: "2026-12-07",
    title: "CraftynMC is live",
    subtitle: "Maintenance is over. Everything is back, and a lot of it is new.",
    body:
        "FearLauncher, the 3D skin studio, the store, the weekly coin races and a full messaging system are all online again. " +
        "Here is everything that changed while we were down.",
    cta: "Show me what's new",
    features: [
        {
            icon: "fa-rocket",
            title: "FearLauncher, one tap away",
            desc: "Our Android client for Minecraft: Java Edition. One download, one login, and your skin, cape, cosmetics and mods are already inside.",
            demo: "launcher",
            accent: "violet",
        },
        {
            icon: "fa-shirt",
            title: "3D skin and cape studio",
            desc: "Paint a skin, hang a cape, and see it on a rotating 3D character before you save. Slim and classic models both supported.",
            demo: "studio",
            accent: "cyan",
        },
        {
            icon: "fa-cube",
            title: "Store with real counts",
            desc: "Mods, plugins, resource packs and shaders with versions, downloads and ratings. Every number comes straight from the database.",
            demo: "store",
            accent: "lime",
        },
        {
            icon: "fa-ranking-star",
            title: "Weekly coin races",
            desc: "Earn coins during the week to climb the board. Top three take 1000, 500 and 100 coins every Monday, and past winners stay in the history.",
            demo: "leaderboard",
            accent: "pink",
        },
        {
            icon: "fa-clock",
            title: "Time on FearLauncher board",
            desc: "A second board for the players who actually live in the launcher. Hours are counted per week and reset every Monday.",
            demo: "clock",
            accent: "indigo",
        },
        {
            icon: "fa-comment-dots",
            title: "Messages that feel like an app",
            desc: "Inbox with real heads, group chats, emoji reactions, quoted replies, seen ticks, typing indicators and coin gifting, all in real time.",
            demo: "chat",
            accent: "violet",
        },
        {
            icon: "fa-users",
            title: "Profiles people want to visit",
            desc: "A 3D character dashboard, badges earned from real activity, a featured project, social links and followers you can browse.",
            demo: "profile",
            accent: "cyan",
        },
        {
            icon: "fa-coins",
            title: "Coins you can actually use",
            desc: "Daily rewards, rewarded ads, referrals and leaderboard prizes. Every credit and debit shows up in your wallet history.",
            demo: "coins",
            accent: "lime",
        },
    ],
};
