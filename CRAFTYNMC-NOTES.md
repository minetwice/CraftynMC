# CraftynMC — what actually works (inventory before the redesign)

Written before deleting the old design, so nothing useful is lost.
The design was only ever **serve-time injection**. The application itself
(routes, models, auth, coins, seasons, launcher, admin) is untouched by any of it.

---

## 1. The stack

| Piece | Where |
|---|---|
| Server | `src/index.js` (Express, serve-time HTML injection) |
| Database | MongoDB via Mongoose |
| Auth | JWT + bcrypt, `src/middleware/requireAuth.js` |
| Static | `public/index.html` (one big file) + `public/js/*` |
| Deploy | Render, branch `redesign-3d-dashboard-cards-copy` |
| Default branch | `CraftynMC-indus` |

---

## 2. API — every route that exists

### Auth — `src/routes/auth.js`
- `POST /api/auth/register`
- `POST /api/auth/login` (admin needs a security code too)
- `GET  /api/auth/me`
- `POST /api/auth/change-password` (verifies the old password)

### Assets / store — `src/routes/assets.js`
- `GET/POST/PUT/DELETE /api/assets`
- categories: `mods`, `plugins`, `resources`, `shaders`, `launcher`
- `resolveDriveDownload()` converts a Drive share link into a direct download
- **non-Drive URLs pass straight through** (GitHub Releases works as-is)

### Coins — `src/routes/coins.js`
- `GET  /api/coins/balance`
- `POST /api/coins/watch-ad` (rewarded ad → coins)
- `GET  /api/coins/ad-status`
- `CoinTransaction` needs `reason` + `balanceAfter`

### Leaderboard / seasons — `src/routes/leaderboard.js`
- `GET /api/leaderboard`, `GET /api/leaderboards`
- two boards: **coins earned this week**, **time online this week**
- `PRIZES = [2000, 1000, 500]`, paid every Monday, staff excluded
- `onlineWeek` / `onlineWeekPrev` so the payout can read the finished week
- Season 1 = week of **Mon 19 Oct 2026** (`SEASON_EPOCH` in `utils/week.js`)

### Presence — `src/routes/presence.js`
- `POST /api/presence` (website heartbeat)
- `POST /api/launcher/heartbeat` (launcher heartbeat)
- `GET  /admin/presence` — two separate lists: website vs launcher

### Analytics — `src/routes/analytics.js`
- `GET /admin/analytics`
- `GET /admin/analytics/daily?days=14` — per day: online, returning vs new,
  repeat %, who spent the most time, average time
- `DailyStat` keeps `timeByUser`

### Player — `src/routes/player.js`
- `GET /api/player/:username` (skin + stats)
- `GET /api/player/search` (suggestions)
- `GET /api/players` (directory, 30 per page)

### Skins — `src/routes/skins.js`
- `GET /skins/:file` — serves the skin PNG and `_card.png` (1200×630 OG card)

### Social
- `src/routes/follow.js` — follow / unfollow / followers / following
- `src/routes/notifications.js` — list, count, read, clear
- `src/routes/reviews.js` — ratings + reviews per project

### Admin — `src/routes/admin.js`
- users (search, roles, gift, ban)
- project approvals
- bans
- settings

### Yggdrasil — `src/routes/yggdrasil.js`
- the launcher's Minecraft auth emulation. **Do not touch.**

### Profile — `src/routes/profile.js`
- profile read/update

---

## 3. Data models — `src/models/`

| Model | Holds |
|---|---|
| `User` | account, role, coins, skin, cape, passwordChangedAt |
| `Asset` | a project (title, desc, category, versions, licence, url, downloads) |
| `CoinTransaction` | every coin movement (`reason`, `balanceAfter`) |
| `DailyStat` | per-day online, returning, new, `timeByUser` |
| `WeeklyAward` | idempotent per `{week, board}` |
| `Review` | rating + text per project |
| `Follow` | follower → following |
| `Notification` | per-user notifications |
| `GameSession` | launcher play sessions |

---

## 4. Utilities — `src/utils/`

- `week.js` — `WEEK_MS`, `weekKey`, `weekStart`, `isStaff`, `STAFF_ROLES`,
  `seasonOf`, `seasonRange`, `SEASON_EPOCH`
- `dailyStats.js` — `recordLogin`, `recordOnline`, `recordNewUser`, `recordTime`
- `notify.js` — push a notification to a user
- `refcode.js` — referral codes
- `skinCard.js` — renders the 1200×630 character OG card (pngjs)
- `keys.js` — the Yggdrasil key pair
- `uuid.js` — UUID helper

---

## 5. Front-end — what each script does

### Features (keep — they are the product)
| Script | Does |
|---|---|
| `asset-hub.js` | the store grid, filters, sorting |
| `project-page.js` | one project's page, versions, download |
| `store.js` | `window.__flAllAssets` |
| `home.js` | the home sections |
| `profile-projects.js` | a user's own projects |
| `edit-assets.js` | editing a project |
| `asset-extras.js` | extra project fields |
| `rich-desc-editor.js` | markdown-ish description editor |
| `drive-link.js` | turns a Drive link into a direct download |
| `download-gate.js` | the 10s ad gate (**currently disabled**, `GATE_ENABLED = false`) |
| `skin-head.js` | draws a Minecraft head from a skin (`window.FearLauncherHead`) |
| `skin-studio.js` | 3D skin upload + preview |
| `profile-3d.js` | 3D character on the profile |
| `player-lookup.js` | search a player, see their character, download their skin |
| `cosmetics-park.js` | the locked Cosmetics section |
| `earn-coins.js` | watch-ad → coins |
| `coin-shop.js` | spend coins |
| `daily-streak.js` | daily reward ladder |
| `referral.js` | invite link + stats |
| `leaderboard.js` | the boards |
| `weekly-board.js` | Season 1 header, progress, hall of fame |
| `follow.js` | follow buttons + follower lists |
| `notifications.js` | the bell + the list |
| `change-password.js` | change password card |
| `presence.js` | website heartbeat |
| `live-stats.js` | live online counts |
| `deep-links.js` | pretty URLs (`/plugins/<name>`, `/player/<name>`) + OG |
| `site-footer.js` | the footer |
| `features-tour.js` | the feature tour |
| `upload-guard.js` | upload validation |
| `admin-login-guard.js` | the admin security-code field |
| `admin-presence.js` | website vs launcher online |
| `admin-analytics.js` | the admin analytics panel |
| `admin-daily.js` | the Daily audience panel |
| `click-guard.js` | shields hidden ad overlays |

### Ads (keep — this is the revenue)
| Script | Does |
|---|---|
| `hilltop-banner.js` | HilltopAds banner zones |
| `hilltop-video-slider.js` | the VAST video slider |
| `monetag.js` | Monetag in-page push (zone `12105284`) |
| `monetag-multi.js` | Monetag Multitag (zone `300964`) |
| `click-popunder.js` | **disabled** — it opened too many tabs |
| `site-ads.js` / `site-banners.js` | older ad helpers |

### Design (this is what is being replaced)
`modrinth-ui.js`, `pixel-loader.js`, `vine-drain.js`, `birch-ui.js`, `clean-ui.js`

---

## 6. Environment variables (Render)

| Var | Purpose |
|---|---|
| `MONGODB_URI` | database |
| `JWT_SECRET` | tokens — **rotate this** |
| `ADMIN_SECURITY_CODE` | second factor for admin login |
| `ADMIN_RECOVERY_TOKEN` | for `/recover` — remove after use |
| `ADSENSE_MODE` | `1` = AdSense-clean build (no popunder, no gate, no rewarded ads) |
| `ADSENSE_CLIENT` | `ca-pub-…` |
| `GOOGLE_SITE_VERIFICATION` | Search Console |
| `BING_SITE_VERIFICATION` | Bing |
| `MONETAG_VERIFICATION` | Monetag |

---

## 7. The launcher APK

- Drive file: `FearLauncherV1.apk` (133,791,104 bytes / 127.6 MB)
- Published to **GitHub Releases** by `.github/workflows/launcher-release.yml`
- Direct link:
  `https://github.com/minetwice/CraftynMC/releases/download/launcher-v1/FearLauncherV1.apk`
- The workflow pulls from Drive with `gdown`, verifies it is a real APK
  (size + zip structure), then attaches it to the `launcher-v1` release.

---

## 8. Things to remember

1. `index.html` is 100 KB and is **never edited** — everything is injected by `src/index.js`.
2. `requireAuth` must be **destructured**: `const { requireAuth } = require(...)`.
3. Every design-script change needs a **new `?v=` cache-buster**.
4. `CoinTransaction` needs `reason` + `balanceAfter` (not `type`/`description`).
5. Season 1 is the week of Mon 19 Oct 2026.
6. Staff never appear on a leaderboard.
7. The `.env` in the repo and `keys/private.pem` are committed — **rotate both**.
8. `GATE_ENABLED = false` in `download-gate.js` — downloads start instantly.
9. Ads: popunders are off; banners, in-page push and the video slider serve.
10. The launcher does not send a security code, so an **admin cannot log in from the launcher**.
