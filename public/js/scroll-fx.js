/* ============================================================
   CraftynMC — scroll experience
   Reads the real scroll position; never hijacks it.
   Animates transform/opacity only. Honours prefers-reduced-motion.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var isSmall = function () { return window.innerWidth <= 900; };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  var pins = [];
  var hsec = null;
  var parallax = [];
  var revealEls = [];
  var bar = null;
  var lastMeasure = 0;
  var queued = false;

  /* ---------------- measure ---------------- */

  function measurePins() {
    pins = Array.prototype.map.call(document.querySelectorAll("[data-pin]"), function (el) {
      return {
        el: el,
        steps: Array.prototype.slice.call(el.querySelectorAll(".sx-step")),
        visual: el.querySelector(".pin-visual"),
        plate: el.querySelector("[data-tilt]"),
        rings: Array.prototype.slice.call(el.querySelectorAll("[data-spin]")),
        top: 0,
        height: 0,
        active: -1,
      };
    });

    var h = document.querySelector("[data-hscroll]");
    hsec = null;
    if (h) {
      hsec = {
        el: h,
        track: h.querySelector(".h-track"),
        bar: h.querySelector(".h-progress span"),
        top: 0,
        height: 0,
        max: 0,
        lastX: null,
      };
    }

    parallax = Array.prototype.map.call(document.querySelectorAll("[data-parallax]"), function (el) {
      return { el: el, speed: parseFloat(el.getAttribute("data-parallax")) || 0.12 };
    });

    refreshGeometry();
  }

  function refreshGeometry() {
    var y = window.pageYOffset;
    pins.forEach(function (p) {
      if (!p.el.offsetParent) { p.top = 0; p.height = 0; return; }
      var r = p.el.getBoundingClientRect();
      p.top = r.top + y;
      p.height = r.height;
    });
    if (hsec) {
      if (!hsec.el.offsetParent) { hsec.top = 0; hsec.height = 0; return; }
      var r = hsec.el.getBoundingClientRect();
      hsec.top = r.top + y;
      hsec.height = r.height;
      if (hsec.track) {
        hsec.max = Math.max(0, hsec.track.scrollWidth - hsec.el.clientWidth + 56);
      }
    }
  }

  /* ---------------- frame ---------------- */

  function frame() {
    queued = false;
    var y = window.pageYOffset;
    var vh = window.innerHeight;
    var now = performance.now();

    /* progress bar */
    if (bar) {
      var total = document.documentElement.scrollHeight - vh;
      bar.style.width = (total > 0 ? clamp(y / total, 0, 1) * 100 : 0) + "%";
    }

    /* geometry can go stale after section switches / late images */
    if (now - lastMeasure > 350) {
      lastMeasure = now;
      refreshGeometry();
    }

    if (!reduceMotion.matches && !isSmall()) {
      /* pinned scenes */
      pins.forEach(function (p) {
        if (!p.height) return;
        var span = p.height - vh;
        var prog = span > 0 ? clamp((y - p.top) / span, 0, 1) : 0;

        var idx = p.steps.length ? clamp(Math.floor(prog * p.steps.length), 0, p.steps.length - 1) : -1;
        if (idx !== p.active) {
          p.active = idx;
          p.steps.forEach(function (s, i) { s.classList.toggle("on", i === idx); });
        }

        if (p.plate) {
          var tilt = (prog - 0.5) * 2;                       /* -1 .. 1 */
          p.plate.style.transform =
            "translate3d(0," + (-26 * tilt).toFixed(1) + "px,0) rotate(" + (tilt * 7).toFixed(2) + "deg) scale(" +
            (0.94 + prog * 0.12).toFixed(3) + ")";
        }
        p.rings.forEach(function (ring, i) {
          var speed = parseFloat(ring.getAttribute("data-spin")) || 0.5;
          ring.style.transform = "rotate(" + (prog * speed * 210).toFixed(1) + "deg)";
        });
        if (p.visual) {
          p.visual.style.transform = "translate3d(0," + ((0.5 - prog) * 30).toFixed(1) + "px,0)";
        }
      });

      /* horizontal gallery */
      if (hsec && hsec.height) {
        var spanH = hsec.height - vh;
        var progH = spanH > 0 ? clamp((y - hsec.top) / spanH, 0, 1) : 0;
        if (hsec.track) {
          var x = -progH * hsec.max;
          if (hsec.lastX === null || Math.abs(x - hsec.lastX) > 0.4) {
            hsec.track.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)";
            hsec.lastX = x;
          }
        }
        if (hsec.bar) hsec.bar.style.width = (progH * 100).toFixed(1) + "%";
      }

      /* hero parallax */
      parallax.forEach(function (b) {
        var shift = clamp(y * b.speed, -140, 320);
        b.el.style.transform = "translate3d(0," + shift.toFixed(1) + "px,0)";
      });
    } else {
      /* small screens / reduced motion: reset everything we touched */
      pins.forEach(function (p) {
        if (p.active !== -2) {
          p.active = -2;
          p.steps.forEach(function (s) { s.classList.add("on"); });
          if (p.plate) p.plate.style.transform = "none";
          p.rings.forEach(function (r) { r.style.transform = "none"; });
          if (p.visual) p.visual.style.transform = "none";
        }
      });
      if (hsec && hsec.lastX !== null) {
        hsec.lastX = null;
        if (hsec.track) hsec.track.style.transform = "none";
        if (hsec.bar) hsec.bar.style.width = "0%";
      }
      parallax.forEach(function (b) { b.el.style.transform = "none"; });
    }
  }

  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(frame);
  }

  /* ---------------- reveals ---------------- */

  function setupReveals() {
    revealEls = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));

    /* stagger siblings so a block pops in one after another */
    revealEls.forEach(function (el) {
      var parent = el.parentElement;
      if (!parent) return;
      var sibs = Array.prototype.filter.call(parent.children, function (c) { return c.hasAttribute("data-reveal"); });
      var idx = sibs.indexOf(el);
      el.style.setProperty("--i", idx > 0 ? Math.min(idx, 5) : 0);
    });
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: "0px 0px -6% 0px" });

    revealEls.forEach(function (el) { io.observe(el); });

    /* safety net: if a browser drops the transition (throttled tab, reduced
       motion edge cases), the block must still end up visible */
    function forceVisible(el) {
      setTimeout(function () {
        if (getComputedStyle(el).opacity === "0") {
          el.style.opacity = "1";
          el.style.filter = "none";
          el.style.transform = "none";
        }
      }, 1400);
    }
    var ioAdd = io.unobserve ? null : null;
    revealEls.forEach(function (el) {
      el.addEventListener("transitionend", function () {}, { once: true });
      var obs = new MutationObserver(function () {
        if (el.classList.contains("in")) { forceVisible(el); obs.disconnect(); }
      });
      obs.observe(el, { attributes: true, attributeFilter: ["class"] });
      if (el.classList.contains("in")) { forceVisible(el); obs.disconnect(); }
    });
  }

  /* ---------------- wallet mirror ---------------- */

  function mirrorWallet() {
    var src = document.getElementById("dashCoins");
    var dst = document.getElementById("coinsBalance");
    if (!src || !dst) return;
    var sync = function () {
      var v = (src.textContent || "0").trim();
      if (dst.textContent !== v) dst.textContent = v;
    };
    sync();
    if ("MutationObserver" in window) {
      new MutationObserver(sync).observe(src, { childList: true, characterData: true, subtree: true });
    }
  }

  /* ---------------- panel search ---------------- */

  function setupSearch() {
    var box = document.getElementById("navSearch");
    if (!box) return;
    var items = Array.prototype.slice.call(document.querySelectorAll(".nav-item[data-section]"));

    function filter() {
      var q = (box.value || "").trim().toLowerCase();
      var shown = 0;
      items.forEach(function (item) {
        var label = (item.textContent || "").trim().toLowerCase();
        var hit = !q || label.indexOf(q) !== -1;
        item.style.display = hit ? "" : "none";
        if (hit) shown++;
      });
      Array.prototype.forEach.call(document.querySelectorAll(".nav-section"), function (sec) {
        var any = Array.prototype.some.call(sec.querySelectorAll(".nav-item"), function (i) {
          return i.style.display !== "none";
        });
        sec.style.display = any ? "" : "none";
      });
      if (q && !shown) box.setAttribute("data-empty", "1");
      else box.removeAttribute("data-empty");
    }

    box.addEventListener("input", filter);
    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { box.value = ""; filter(); box.blur(); return; }
      if (e.key !== "Enter") return;
      var first = items.filter(function (i) { return i.style.display !== "none"; })[0];
      if (first) {
        window.showSection(first.getAttribute("data-section"));
        box.value = "";
        filter();
      }
    });
  }

  /* ---------------- bubbles ---------------- */

  function setupBubbles() {
    var box = document.getElementById("bubbles");
    if (!box || reduceMotion.matches) return;
    box.innerHTML = "";
    var count = window.innerWidth < 700 ? 12 : 22;
    for (var i = 0; i < count; i++) {
      var b = document.createElement("i");
      var size = 10 + Math.random() * 46;
      b.style.width = size + "px";
      b.style.height = size + "px";
      b.style.left = Math.round(Math.random() * 96) + "%";
      b.style.animationDuration = (16 + Math.random() * 16).toFixed(1) + "s, " + (3 + Math.random() * 3).toFixed(1) + "s";
      b.style.animationDelay = "-" + (Math.random() * 18).toFixed(1) + "s, 0s";
      b.style.opacity = (0.25 + Math.random() * 0.5).toFixed(2);
      box.appendChild(b);
    }
  }

  /* ---------------- card tilt ---------------- */

  function setupTilt() {
    if (reduceMotion.matches || isSmall()) return;
    var cards = document.querySelectorAll(".card, .hub-card, .stat-card, .earn-card");
    Array.prototype.forEach.call(cards, function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add("tilt-live");
        card.style.transform = "perspective(900px) rotateX(" + (-py * 5).toFixed(2) +
          "deg) rotateY(" + (px * 6).toFixed(2) + "deg) translateY(-3px)";
      });
      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
        setTimeout(function () { card.classList.remove("tilt-live"); }, 260);
      });
    });
  }

  /* ---------------- boot ---------------- */

  function boot() {
    bar = document.getElementById("scrollBar");
    measurePins();
    setupReveals();
    mirrorWallet();
    setupSearch();
    setupBubbles();
    setupTilt();
    onScroll();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () {
      refreshGeometry();
      onScroll();
    }, { passive: true });
    window.addEventListener("load", function () { refreshGeometry(); onScroll(); });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { refreshGeometry(); onScroll(); });
    }

    /* sections are display:none until shown — re-measure when the app switches */
    var originalShow = window.showSection;
    if (typeof originalShow === "function") {
      window.showSection = function (id) {
        var out = originalShow.apply(this, arguments);

        /* a panel switch is not a scroll reveal: bring the panel to the top
           and show its content immediately, even if the page was scrolled */
        if (id !== "authView") {
          window.scrollTo(0, 0);
          var sec = document.getElementById(id);
          if (sec) {
            Array.prototype.forEach.call(sec.querySelectorAll("[data-reveal]"), function (el) {
              el.classList.add("in");
            });
          }
        }

        requestAnimationFrame(function () {
          setTimeout(function () { measurePins(); onScroll(); }, 60);
        });
        return out;
      };
    }

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function () {
        setupReveals();
        onScroll();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* ------------------------------------------------------------
     Slow zone: while a feature scene is on screen, the page scrolls
     at a third of the normal speed so each feature gets a moment.
     ------------------------------------------------------------ */
  (function slowScroll() {
    var scenes = Array.prototype.slice.call(document.querySelectorAll("[data-pin]"));
    if (!scenes.length) return;

    var SLOW = 0.34;
    var enabled = true;

    function sceneOnScreen() {
      var mid = window.innerHeight * 0.5;
      for (var i = 0; i < scenes.length; i++) {
        var r = scenes[i].getBoundingClientRect();
        if (r.top < mid && r.bottom > mid) return true;
      }
      return false;
    }

    window.addEventListener("wheel", function (e) {
      if (!enabled || e.ctrlKey || e.metaKey) return;
      if (!sceneOnScreen()) return;
      /* the scene owns the wheel: move slowly instead of jumping */
      e.preventDefault();
      window.scrollBy(0, e.deltaY * SLOW);
    }, { passive: false });

    /* keep the keyboard usable but still gentle */
    window.addEventListener("keydown", function (e) {
      if (!enabled || !sceneOnScreen()) return;
      if (e.key !== "PageDown" && e.key !== "PageUp" && e.key !== " ") return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      e.preventDefault();
      var step = (window.innerHeight * 0.55) * (e.key === "PageUp" ? -1 : 1);
      window.scrollBy(0, step * SLOW);
    });

    /* touch: dampen the drag a little so the scene does not fly past */
    var touchY = null;
    window.addEventListener("touchstart", function (e) {
      touchY = e.touches[0] ? e.touches[0].clientY : null;
    }, { passive: true });
    window.addEventListener("touchmove", function (e) {
      if (!enabled || touchY === null || !sceneOnScreen()) return;
      var y = e.touches[0] ? e.touches[0].clientY : null;
      if (y === null) return;
      var delta = (touchY - y) * (1 - SLOW);
      touchY = y;
      if (delta) window.scrollBy(0, delta);
    }, { passive: true });

    /* a tiny badge so it never feels broken */
    var chip = document.createElement("div");
    chip.className = "slow-chip";
    chip.innerHTML = '<i class="fas fa-gauge-simple-high"></i> slow scroll';
    document.body.appendChild(chip);

    var raf = null;
    function paint() {
      raf = null;
      chip.classList.toggle("on", sceneOnScreen());
    }
    window.addEventListener("scroll", function () {
      if (!raf) raf = requestAnimationFrame(paint);
    }, { passive: true });
    paint();
  })();

  /* ------------------------------------------------------------
     The handbook: a 3D book that opens as you scroll and flips one
     feature page at a time.
     ------------------------------------------------------------ */
  (function handbook() {
    var sec = document.querySelector("[data-book]");
    if (!sec) return;

    var cover = sec.querySelector("#bookCover");
    var pages = Array.prototype.slice.call(sec.querySelectorAll(".book-page"));
    var dots = sec.querySelector("#bookDots");
    if (!pages.length) return;

    /* ---------- magic dust ---------- */
    var dust = sec.querySelector("#bookParticles");
    if (dust) {
      var bits = [];
      for (var d = 0; d < 26; d++) {
        var size = 2 + Math.random() * 4;
        var left = Math.random() * 100;
        var top = 55 + Math.random() * 45;
        var dur = 5 + Math.random() * 7;
        var delay = -Math.random() * 8;
        var dx = (Math.random() * 60 - 30).toFixed(0);
        bits.push('<i style="left:' + left.toFixed(1) + '%;top:' + top.toFixed(1) + '%;width:' + size.toFixed(1) +
          'px;height:' + size.toFixed(1) + 'px;animation-duration:' + dur.toFixed(1) + 's;animation-delay:' + delay.toFixed(1) +
          's;--dx:' + dx + 'px"></i>');
      }
      dust.innerHTML = bits.join("");
    }

    /* ---------- butterflies ---------- */
    var flutter = sec.querySelector("#bookFlutter");
    if (flutter) {
      var flies = [];
      for (var f = 0; f < 5; f++) {
        var left = 8 + Math.random() * 78;
        var top = 12 + Math.random() * 62;
        var dur = 9 + Math.random() * 7;
        var delay = -Math.random() * 9;
        flies.push('<span class="butterfly" style="left:' + left.toFixed(1) + '%;top:' + top.toFixed(1) +
          '%;animation-duration:' + dur.toFixed(1) + 's;animation-delay:' + delay.toFixed(1) +
          's"><i></i><i></i></span>');
      }
      flutter.innerHTML = flies.join("");
    }

    /* the book stays razor sharp: no motion blur over this section */
    document.documentElement.classList.add("book-in-view");

    /* the first page must sit on top of the stack */
    pages.forEach(function (pg, i) { pg.style.zIndex = String(pages.length - i); });

    if (dots) dots.innerHTML = pages.map(function () { return "<i></i>"; }).join("");
    var dotEls = dots ? Array.prototype.slice.call(dots.children) : [];

    var top = 0, height = 0;
    var fire = 0, lastBookTime = 0, lastBookY = 0;

    function measure() {
      var r = sec.getBoundingClientRect();
      top = r.top + window.scrollY;
      height = sec.offsetHeight;
    }

    var lastP = -1;
    function update() {
      var vh = window.innerHeight;
      var p = (window.scrollY - top) / Math.max(1, height - vh);
      p = Math.max(0, Math.min(1, p));
      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;

      /* progress for the CSS side (particles drift, glow breathes) */
      sec.style.setProperty("--bookP", p.toFixed(3));

      /* the dragon breathes fire while the section is moving */
      var now = Date.now();
      var dt = now - (lastBookTime || now);
      var dy = Math.abs((window.scrollY || 0) - (lastBookY || 0));
      lastBookTime = now;
      lastBookY = window.scrollY || 0;

      var speed = dt > 0 ? dy / dt : 0;            /* px per ms */
      var target = Math.min(1, speed * 1.4 + (p > 0.12 ? 0.12 : 0));
      fire = fire + (target - fire) * 0.25;
      if (fire < 0.02) fire = 0;
      sec.style.setProperty("--fire", fire.toFixed(3));
      /* set it on the dragon too: custom properties do not always reach a
         transformed 3D child in every engine */
      var dragonEl = sec.querySelector("#bookDragon");
      if (dragonEl) dragonEl.style.setProperty("--fire", fire.toFixed(3));

      /* the fire layer is HTML, so its style is reliable everywhere */
      var fireEl = sec.querySelector("#dragonFire");
      if (fireEl) {
        fireEl.style.opacity = (0.05 + fire * 0.95).toFixed(3);
        fireEl.style.transform = "scaleX(" + (0.55 + fire * 0.95).toFixed(3) + ") scaleY(" + (0.85 + fire * 0.3).toFixed(3) + ")";
      }

      /* the cover swings open over the first fifth of the section */
      var open = Math.min(1, p / 0.18);
      var eased = 1 - Math.pow(1 - open, 3);
      if (cover) cover.style.transform = "rotateY(" + (-168 * eased).toFixed(2) + "deg)";

      /* then the pages turn, one after another */
      var n = pages.length;
      var start = 0.16, span = 0.80;
      var active = 0;

      pages.forEach(function (pg, i) {
        var at = start + (span / n) * i;
        var flipped = p >= at;
        if (flipped !== pg.classList.contains("flipped")) {
          pg.classList.toggle("flipped", flipped);
          /* paper physics: the sheet lifts, curls and settles */
          pg.classList.add("turning");
          (function (el) {
            clearTimeout(el.__t);
            el.__t = setTimeout(function () { el.classList.remove("turning"); }, 760);
          })(pg);
        }
        if (p >= at) active = Math.min(n - 1, i + (p >= at + (span / n) ? 1 : 0));
      });

      dotEls.forEach(function (d, i) { d.classList.toggle("on", i === active); });
    }

    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", function () { measure(); update(); });
    window.addEventListener("load", function () { measure(); update(); });
    update();
  })();
})();
