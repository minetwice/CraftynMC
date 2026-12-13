# For Aasma — Dreamy Night Sky Romance

Ek single-page love letter website — cinematic, glassmorphism cards, starfield, typewriter,
timeline, love counter aur birthday countdown.

## Files

```
index.html   → structure (sections)
style.css    → poora design (colors, fonts, animations)
script.js    → CONFIG + saari animations & logic
song.mp3     → gaana (Dilruba Dilnasheen)
media/       → lyric-video ke liye 12 photos (g1..g4, b1..b3, c1..c5)
```

Sirf `index.html` browser me kholo — sab chal jayega. Koi build step nahi.

## Content badalna (sabse aasan)

`script.js` ke sabse upar `CONFIG` object hai. Sirf wahan edit karo:

```js
const CONFIG = {
  name: "Aasma",
  petNames: ["jaan", "shabbo", "shona", "baccha"],
  startDate: "2024-01-01",          // footer ka "since" counter
  birthday: "2027-09-04T00:00:00+05:30",  // countdown
  loveCount: 1000000,               // counter ka start
  typeLines: [ ... ],               // hero ki ghoomti lines
  reasons: [ { icon, title, line } ],   // 6 cards
  letter: [ "para 1", "para 2" ],   // love letter
  timeline: [ { date, title, line } ]   // milestones
};
```

Hero ka naam `index.html` me `<h1 id="heroTitle">For Aasma</h1>` se badalta hai.

## Features

- Canvas starfield (parallax) + shooting stars + floating hearts + aurora blobs + grain
- Hero: letter-by-letter reveal, typewriter, time-based greeting (morning/afternoon/evening/night)
- 6 glassmorphism cards — 3D tilt + sheen on desktop, tap par heart burst on mobile
- Love letter — line-by-line scroll reveal
- Timeline — line scroll ke saath draw hoti hai, dots glow karte hain
- Love counter — count-up + "Aur bolo!" button (localStorage me save rehta hai)
- Birthday countdown — 4 September tak live ticking
- Surprise button — confetti + heart rain
- Scroll progress bar, reduced-motion support, mobile-first responsive

## Host karna

**GitHub Pages / Render / Netlify / Vercel** — teeno files ek hi folder me rakho.
Agar repo ke `public/` folder me daal rahe ho:

```
public/index.html
public/style.css
public/script.js
```

`<link rel="stylesheet" href="style.css">` aur `<script src="script.js">` relative hain,
isliye koi path badalna nahi padega.

## Gaana / lyric video

`script.js` me `CUES` array hai — har entry me:

```js
{ t: 28, txt: "Tera asar hardam roobroo…", img: "media/c1.jpg" }
```

- `t` = gaane ka second (kitni der baad line aani chahiye)
- `txt` = lyric line
- `img` = us waqt kaunsi photo dikhegi

Timing badalni ho to bas `t` ka number badlo. Photo badalni ho to `img` ka path.

**Zaroori:** gaana chalane ke liye `song.mp3` usi folder me hona chahiye jahan
`index.html` hai.

## Note

- Gaana/fonts internet se load hote hain (Google Fonts). Baaki sab offline chalta hai.
- `prefers-reduced-motion` on hone par saari animations band ho jaati hain.
