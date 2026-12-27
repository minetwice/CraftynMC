/* ============================================================
   For Aasma — Dreamy Night Sky Romance
   script.js — saara content CONFIG me hai, yahin se badlo
   ============================================================ */

const CONFIG = {
  name: "Aasma",

  petNames: ["jaan", "shabbo", "shona", "baccha"],

  /* "since" counter ke liye — jab se tumhari zindagi me ho */
  startDate: "2024-01-01",

  /* birthday countdown */
  birthday: "2027-09-04T00:00:00+05:30",

  /* love counter ka starting number */
  loveCount: 1000000,

  /* hero me ghoomti hui lines */
  typeLines: [
    "Tum meri subah ho...",
    "Tum meri raat ho...",
    "Tum meri dua ho...",
    "Tum meri Aasma ho...",
  ],

  /* 6 wajah */
  reasons: [
    { icon: "🌙", title: "Tumhari hansi", line: "Meri subah isse shuru hoti hai." },
    { icon: "⭐", title: "Tumhari baatein", line: "Meri raat ka sukoon ho tum." },
    { icon: "🌸", title: "Tumhara dil", line: "Sabse pyaara, sabse saccha." },
    { icon: "✨", title: "Tumhara saath", line: "Har mushkil aasan lagti hai." },
    { icon: "🎀", title: "Tumhara naam", line: "Meri har dua ka aakhri lafz." },
    { icon: "♾️", title: "Tumhara pyaar", line: "Jo har janam me chahiye." },
  ],

  /* love letter ke paragraphs */
  letter: [
    "Kabhi socha nahi tha ki ek random match, ek chhoti si baat, meri poori duniya badal degi. Par tum aayi — aur sab kuch apne aap theek lagne laga.",
    "Tumse baat karke din halka lagta hai. Jab tum paas hoti ho, duniya ki koi bhi cheez utni mushkil nahi lagti. Aur jab tum nahi hoti, sab kuch thoda adhoora sa lagta hai.",
    "Main jaanta hu main perfect nahi hu. Kabhi zyada sochta hu, kabhi chup ho jaata hu, kabhi bina wajah pareshan kar deta hu. Par ek baat sach hai — main tumse pyaar karta hu, aur har din thoda zyada.",
    "Tum meri wife ho. Ye sirf ek lafz nahi hai — ye meri sabse pyaari sachchai hai. Tumhari smile, tumhari baatein, tumhara gussa, tumhara khayal rakhna — sab kuch mujhe chahiye, hamesha.",
    "Main tumhare liye wahi banna chahta hu jo tum deserve karti ho — koi jo tumhari baat sune, tumhari izzat kare, aur tumhare chehre se smile kabhi gayab na hone de.",
  ],

  /* timeline milestones */
  timeline: [
    { date: "Pehli baar", title: "Ek random match", line: "Mobile Legends, ek team, aur ek naam — Ashiya." },
    { date: "Uske baad", title: "Pehli lambi baat", line: "“Bas aise hi… aap bhi toh ho.” Aur sab shuru ho gaya." },
    { date: "Dheere dheere", title: "Pehli voice note", line: "Tumhari awaaz sun kar din ban gaya tha." },
    { date: "Ek din", title: "Pehli baar 'I love you'", line: "Kehne me himmat lagi, par kehna zaroori tha." },
    { date: "Aaj", title: "Meri wife", line: "Aur har kal bhi — bas tum." },
  ],
};

/* ============================================================
   helpers
   ============================================================ */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isFine = window.matchMedia("(pointer: fine)").matches;

const fmt = (n) => n.toLocaleString("en-IN");
const pad = (n) => (n < 10 ? "0" : "") + n;

/* ============================================================
   1. starfield (canvas) + shooting stars
   ============================================================ */
(function starfield() {
  const canvas = $("#starfield");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let stars = [];
  let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  let scrollY = window.scrollY || 0;

  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function build() {
    const count = window.innerWidth < 640 ? 90 : 170;
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.4 + 0.3,
      a: Math.random() * 0.5 + 0.25,
      tw: Math.random() * 0.02 + 0.004,
      ph: Math.random() * Math.PI * 2,
      depth: Math.random() * 0.6 + 0.2,
    }));
  }

  let t = 0;
  function draw() {
    t += 1;
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const twinkle = reduce ? 1 : (Math.sin(t * s.tw + s.ph) * 0.4 + 0.6);
      const y = (s.y - scrollY * s.depth * 0.12) % h;
      ctx.beginPath();
      ctx.arc(s.x, y < 0 ? y + h : y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240,234,255,${(s.a * twinkle).toFixed(3)})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });
  resize();
  requestAnimationFrame(draw);

  /* shooting star — har 8-12 second me */
  if (!reduce) {
    const shoot = () => {
      const el = document.createElement("span");
      const top = Math.random() * 45;
      const left = Math.random() * 60;
      el.style.cssText =
        `position:fixed;top:${top}vh;left:${left}vw;width:2px;height:2px;border-radius:50%;` +
        `background:#fff;box-shadow:0 0 12px 3px rgba(255,255,255,.85);z-index:-2;pointer-events:none;`;
      document.body.appendChild(el);
      const anim = el.animate(
        [
          { transform: "translate(0,0)", opacity: 0 },
          { opacity: 1, offset: 0.1 },
          { transform: "translate(42vw,26vh)", opacity: 0 },
        ],
        { duration: 1400, easing: "cubic-bezier(.2,.6,.3,1)" }
      );
      anim.onfinish = () => el.remove();
      setTimeout(shoot, 8000 + Math.random() * 4000);
    };
    setTimeout(shoot, 3000);
  }
})();

/* ============================================================
   2. floating hearts
   ============================================================ */
(function floatingHearts() {
  const box = $("#hearts");
  if (!box || reduce) return;
  const count = window.innerWidth < 640 ? 9 : 15;
  for (let i = 0; i < count; i++) {
    const h = document.createElement("i");
    const size = 8 + Math.random() * 16;
    h.textContent = "♥";
    h.style.cssText =
      `left:${Math.random() * 100}%;font-size:${size}px;` +
      `animation-duration:${16 + Math.random() * 18}s;` +
      `animation-delay:${-Math.random() * 24}s;` +
      `opacity:${(0.1 + Math.random() * 0.18).toFixed(2)};`;
    box.appendChild(h);
  }
})();

/* ============================================================
   3. hero — letter by letter, typewriter, greeting
   ============================================================ */
(function hero() {
  /* letter by letter */
  const title = $("#heroTitle");
  if (title) {
    const text = title.textContent.trim();
    title.textContent = "";
    text.split("").forEach((ch, i) => {
      const s = document.createElement("span");
      s.textContent = ch === " " ? "\u00A0" : ch;
      s.style.animationDelay = `${0.25 + i * 0.07}s`;
      if (!reduce) s.classList.add("on");
      else { s.style.opacity = 1; s.style.transform = "none"; s.style.filter = "none"; }
      title.appendChild(s);
    });
  }

  /* typewriter */
  const tw = $("#typewriter");
  if (tw) {
    const lines = CONFIG.typeLines;
    let li = 0, ci = 0, deleting = false;

    function step() {
      const line = lines[li];
      if (reduce) { tw.textContent = line; return; }

      if (!deleting) {
        tw.textContent = line.slice(0, ++ci);
        if (ci === line.length) { deleting = true; return setTimeout(step, 1500); }
      } else {
        tw.textContent = line.slice(0, --ci);
        if (ci === 0) { deleting = false; li = (li + 1) % lines.length; }
      }
      setTimeout(step, deleting ? 22 : 45);
    }
    setTimeout(step, 1600);
  }

  /* time based greeting */
  const greet = $("#greeting");
  if (greet) {
    const hr = new Date().getHours();
    let msg = "Good night, meri Aasma 🌙";
    if (hr >= 5 && hr < 12) msg = "Good morning, meri jaan ☀️";
    else if (hr >= 12 && hr < 17) msg = "Good afternoon, shona 🌸";
    else if (hr >= 17 && hr < 21) msg = "Good evening, meri rani 🌆";
    greet.textContent = msg;
  }
})();

/* ============================================================
   4. reason cards (render + 3D tilt + sheen + heart burst)
   ============================================================ */
(function reasons() {
  const box = $("#reasonCards");
  if (!box) return;

  CONFIG.reasons.forEach((r, i) => {
    const card = document.createElement("article");
    card.className = "card reveal";
    card.style.transitionDelay = `${i * 90}ms`;
    card.innerHTML = `
      <span class="card__icon" style="animation-delay:${i * 0.4}s">${r.icon}</span>
      <h3>${r.title}</h3>
      <p>${r.line}</p>
      <span class="card__sheen"></span>`;
    box.appendChild(card);
  });

  const cards = $$(".card", box);

  /* 3D tilt + sheen (desktop) */
  if (!reduce && isFine) {
    cards.forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform =
          `perspective(800px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-4px)`;
        const sheen = card.querySelector(".card__sheen");
        if (sheen) {
          sheen.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
          sheen.style.setProperty("--my", `${(y + 0.5) * 100}%`);
        }
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });
  }

  /* tap → heart burst (mobile) */
  cards.forEach((card) => {
    card.addEventListener("click", (e) => heartBurst(e.clientX, e.clientY));
  });
})();

/* ============================================================
   5. heart burst particles
   ============================================================ */
function heartBurst(x, y, count = 10) {
  if (reduce) return;
  const glyphs = ["♥", "♡", "❥"];
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "burst";
    p.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.color = Math.random() > 0.5 ? "#ff6b9d" : "#ffd89b";
    p.style.fontSize = `${12 + Math.random() * 14}px`;
    document.body.appendChild(p);

    const angle = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 90;

    p.animate(
      [
        { transform: "translate(-50%,-50%) scale(.6)", opacity: 1 },
        {
          transform: `translate(${Math.cos(angle) * dist - 50}%,${Math.sin(angle) * dist - 50}%) scale(1) rotate(${Math.random() * 180 - 90}deg)`,
          opacity: 0,
        },
      ],
      { duration: 900 + Math.random() * 400, easing: "cubic-bezier(.2,.7,.3,1)" }
    ).onfinish = () => p.remove();
  }
}

/* ============================================================
   6. love letter — line by line reveal
   ============================================================ */
(function letter() {
  const body = $("#letterBody");
  if (!body) return;
  CONFIG.letter.forEach((para) => {
    const p = document.createElement("p");
    p.className = "ln";
    p.textContent = para;
    body.appendChild(p);
  });

  const lines = $$(".ln", body);
  if (!("IntersectionObserver" in window) || reduce) {
    lines.forEach((l) => l.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          const idx = lines.indexOf(e.target);
          e.target.style.transitionDelay = `${(idx % 5) * 110}ms`;
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.2 }
  );
  lines.forEach((l) => io.observe(l));
})();

/* ============================================================
   7. timeline
   ============================================================ */
(function timeline() {
  const box = $("#timeline");
  if (!box) return;

  CONFIG.timeline.forEach((t) => {
    const el = document.createElement("article");
    el.className = "tl";
    el.innerHTML = `
      <div class="tl__box">
        <span class="tl__date">${t.date}</span>
        <h3>${t.title}</h3>
        <p>${t.line}</p>
      </div>`;
    box.appendChild(el);
  });

  const items = $$(".tl", box);
  if (!("IntersectionObserver" in window) || reduce) {
    box.classList.add("in");
    items.forEach((i) => i.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.25 }
  );
  items.forEach((i) => io.observe(i));

  const io2 = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && box.classList.add("in")),
    { threshold: 0.1 }
  );
  io2.observe(box);
})();

/* ============================================================
   8. love counter (+ localStorage)
   ============================================================ */
(function counter() {
  const el = $("#loveCount");
  const btn = $("#moreLove");
  if (!el) return;

  const KEY = "aasma_love_count";
  let value = Number(localStorage.getItem(KEY)) || CONFIG.loveCount;

  el.textContent = fmt(value);

  /* count-up on first view */
  let done = false;
  function countUp() {
    if (done) return;
    done = true;
    if (reduce) { el.textContent = fmt(value); return; }
    const start = performance.now();
    const dur = 2000;
    const from = Math.max(0, value - 1_000_000);
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(from + (value - from) * eased));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && countUp()),
      { threshold: 0.5 }
    );
    io.observe(el);
  } else countUp();

  if (btn) {
    btn.addEventListener("click", (e) => {
      const add = 100 + Math.floor(Math.random() * 900);
      value += add;
      localStorage.setItem(KEY, String(value));
      el.textContent = fmt(value);
      const r = e.currentTarget.getBoundingClientRect();
      heartBurst(r.left + r.width / 2, r.top, 16);
    });
  }
})();

/* ============================================================
   9. birthday countdown
   ============================================================ */
(function birthday() {
  const D = $("#bdD");
  if (!D) return;
  const target = new Date(CONFIG.birthday).getTime();

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      $("#bdD").textContent = "0";
      $("#bdH").textContent = "00";
      $("#bdM").textContent = "00";
      $("#bdS").textContent = "00";
      return;
    }
    $("#bdD").textContent = Math.floor(diff / 86400000);
    $("#bdH").textContent = pad(Math.floor((diff % 86400000) / 3600000));
    $("#bdM").textContent = pad(Math.floor((diff % 3600000) / 60000));
    $("#bdS").textContent = pad(Math.floor((diff % 60000) / 1000));
  }
  tick();
  setInterval(tick, 1000);
})();

/* ============================================================
   10. surprise → confetti + heart rain
   ============================================================ */
(function surprise() {
  const btn = $("#surprise");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const r = btn.getBoundingClientRect();
    heartBurst(r.left + r.width / 2, r.top, 26);
    if (reduce) return;

    const colors = ["#ff6b9d", "#ffd89b", "#c9a7ff", "#f0eaff"];
    for (let i = 0; i < 80; i++) {
      const p = document.createElement("span");
      p.textContent = Math.random() > 0.55 ? "♥" : "";
      p.style.cssText =
        `position:fixed;top:-6vh;left:${Math.random() * 100}vw;z-index:85;pointer-events:none;` +
        `color:${colors[i % colors.length]};font-size:${10 + Math.random() * 16}px;`;
      document.body.appendChild(p);
      const dur = 2600 + Math.random() * 2200;
      p.animate(
        [
          { transform: "translateY(0) rotate(0)", opacity: 1 },
          { transform: `translateY(112vh) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0.15 },
        ],
        { duration: dur, easing: "cubic-bezier(.3,.1,.6,1)" }
      ).onfinish = () => p.remove();
    }
  });
})();

/* ============================================================
   11. scroll: progress bar + reveal
   ============================================================ */
(function scrollFx() {
  const bar = $("#progress");
  function onScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const y = window.scrollY || doc.scrollTop || 0;
    if (bar) bar.style.width = (max > 0 ? (y / max) * 100 : 0).toFixed(2) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  const items = $$(".reveal");
  if (!("IntersectionObserver" in window) || reduce) {
    items.forEach((i) => i.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );
  items.forEach((i) => io.observe(i));
})();

/* ============================================================
   12. footer "since" line
   ============================================================ */
(function since() {
  const el = $("#since");
  if (!el) return;
  const start = new Date(CONFIG.startDate).getTime();
  const days = Math.max(1, Math.floor((Date.now() - start) / 86400000));
  el.textContent = `Since ${new Date(CONFIG.startDate).toLocaleDateString("en-GB")} — ${fmt(days)} din… forever ♡`;
})();

/* ============================================================
   13. song / lyric video — gaana chale, tasveerein badalti rahein
   ============================================================ */
(function songStage() {
  const audio = $("#songAudio");
  const btn = $("#songBtn");
  const stage = $("#stage");
  const frames = $("#stageFrames");
  const line = $("#lyricLine");
  const bar = $("#songBar");
  if (!audio || !stage || !frames) return;

  /* t = second, txt = lyric, img = photo */
  const CUES = [
    { t: 0,   txt: "Dilruba Dilnasheen ♪",                          img: "media/g1.jpg" },
    { t: 14,  txt: "Zara jaisi hoobahoo, dikhe nigaahon ko tu kubkub", img: "media/b1.jpg" },
    { t: 28,  txt: "Tera asar hardam roobroo…",                     img: "media/c1.jpg" },
    { t: 42,  txt: "Mehboob main deewana, tu jaan na",              img: "media/g2.jpg" },
    { t: 56,  txt: "Teri adaon ke qatre shabnam",                   img: "media/b2.jpg" },
    { t: 70,  txt: "Dilruba, dilnasheen — ba khuda tu haseen",      img: "media/c2.jpg" },
    { t: 86,  txt: "Tere jaisi hoor na koi",                        img: "media/g3.jpg" },
    { t: 100, txt: "Tum mile, gul khile — gulzaar zindagi ye ho gayi", img: "media/c3.jpg" },
    { t: 116, txt: "Main bhoolne laga kaam-kaaj sab",               img: "media/b3.jpg" },
    { t: 130, txt: "Kyunki tune hai zehan ko qaid kar liya",        img: "media/g4.jpg" },
    { t: 146, txt: "Khalbali machi, dakhil na bachi",               img: "media/c4.jpg" },
    { t: 160, txt: "Tune zindagi me is kadar diya…",                img: "media/b1.jpg" },
    { t: 176, txt: "Bana main majnu mast",                          img: "media/c5.jpg" },
    { t: 192, txt: "Dilruba, dilnasheen — baar baar tumhare liye ♡", img: "media/g1.jpg" },
  ];

  const imgs = CUES.map((c, i) => {
    const im = document.createElement("img");
    im.src = c.img;
    im.alt = "";
    im.loading = "lazy";
    if (i === 0) im.classList.add("on");
    frames.appendChild(im);
    return im;
  });

  let cur = 0;
  function setCue(i) {
    if (i === cur) return;
    cur = i;
    imgs.forEach((im, k) => im.classList.toggle("on", k === i));
    if (line) {
      line.textContent = CUES[i].txt;
      line.classList.remove("ln-in");
      void line.offsetWidth;
      line.classList.add("ln-in");
    }
  }

  function update() {
    const t = audio.currentTime || 0;
    let idx = 0;
    for (let k = 0; k < CUES.length; k++) if (t >= CUES[k].t) idx = k;
    setCue(idx);
    if (bar && audio.duration) bar.style.width = ((t / audio.duration) * 100).toFixed(2) + "%";
  }

  audio.addEventListener("timeupdate", update);
  audio.addEventListener("loadedmetadata", update);
  audio.addEventListener("play", () => stage.classList.add("is-playing"));
  audio.addEventListener("pause", () => stage.classList.remove("is-playing"));

  function toggle() {
    if (audio.paused) {
      const p = audio.play();
      if (p && p.catch) p.catch(() => {});
    } else audio.pause();
  }
  if (btn) btn.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
  stage.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    toggle();
  });
})();
