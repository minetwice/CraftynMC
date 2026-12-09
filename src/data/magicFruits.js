/* The Magic Fruits SMP resource pack, seeded into the store on boot. */
module.exports = {
    name: "Magic Fruits — Resource Pack",
    category: "resources",
    version: "1.0",
    supportedVersions: ["1.21.4", "1.21.5", "1.21.6", "1.21.7", "1.21.8"],
    loaders: ["OptiFine", "CIT Resewn", "Fabric", "Forge", "NeoForge"],
    licence: "All Rights Reserved",
    environment: "client",
    uploadedBy: "Twicefear",
    downloadUrl: "/downloads/MagicalFruitsSmp_RESOURCES_PACK.zip",
    iconUrl: "/img/fruit-smp.png",
    previewUrl: "/img/fruit-smp.png",
    fileSize: 7909258,
    coinCost: 0,
    lore: "Official CIT pack for the Magic Fruits plugin — 11 fruits with full artwork, made by Twicefear.",
    links: [
        "Launcher|https://craftynmc.onrender.com/",
    ],
    /* brand buttons: Discord + the showcase video */
    socials: [
        { kind: "discord", url: "https://discord.gg/b3uj4YPYAu" },
        { kind: "youtube", url: "https://youtu.be/_jhQ1VjAaHU" },
    ],
    videoUrl: "https://youtu.be/_jhQ1VjAaHU",
    /* resolved to the real plugin id at seed time */
    relatedName: "Magic Fruits",
    relatedCategories: ["plugins"],
    description: `## Magic Fruits — the official SMP resource pack

This is the pack that makes the **Magic Fruits plugin** look like a real feature instead of renamed carrots. Every fruit gets its own high-resolution artwork, wired in through **OptiFine CIT**, so the moment the plugin renames an item the texture swaps on your screen.

Made and maintained by **Twicefear** · \`pack_format 46\` · **29 files · 7.5 MB**.

### The eleven fruits

| Fruit | The idea behind it |
|---|---|
| **Cyclone** | A spinning storm you throw at people |
| **Dracula** | Bite, drain, heal |
| **Nature** | Roots and vines, area control |
| **Portal** | Blink across the map |
| **Star** | A bright burst, blinding light |
| **Thief** | Take what is not yours |
| **Throne** | Built for holding ground |
| **Thunder** | Call lightning on a target |
| **Tsunami** | A wave that sweeps players away |
| **Void** | A hole that swallows everything |
| **Wind** | Pure speed and knockback |

### How it works (important)

This pack uses **CIT — Custom Item Textures**. It does **not** replace vanilla items directly; it watches the item's **name** and swaps the texture when the name matches.

- That means the **plugin must be installed on the server** and it must name the item exactly as the pack expects.
- On the client you need CIT support: **OptiFine** (any modern version) or **CIT Resewn** on Fabric.
- Vanilla Minecraft alone will not show these textures — that is not a bug, it is how CIT works.

### What is inside the zip

\`\`\`
assets/minecraft/optifine/cit/fruits/
  cyclone.png   + cyclone.properties
  dracula.png   + dracula.properties
  nature.png    + nature.properties
  portal.png    + portal.properties
  star.png      + star.properties
  thief.png     + thief.properties
  throne.png    + throne.properties
  thunder.png   + thunder.properties
  tsunami.png   + tsunami.properties
  void.png      + void.properties
  wind.png      + wind.properties
pack.mcmeta  (pack_format 46)
\`\`\`

11 textures, 11 CIT rules, one pack file.

### Install

1. Download the zip below — **do not unzip it**.
2. Drop it into \`.minecraft/resourcepacks\`.
3. In game: **Options → Resource Packs**, move **Magic Fruits** to the right.
4. Make sure OptiFine (or CIT Resewn) is installed, then join the server.
5. Hold a fruit from the plugin — the texture should appear straight away.

### Notes

- Client side only. The server still needs the Magic Fruits plugin.
- Free to download here. Please do not re-upload it as your own pack.
- Something looks wrong? Hit **Report this project** and it gets fixed in the next build.`,
};
