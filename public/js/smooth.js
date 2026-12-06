/* ============================================================
   BUTTER SMOOTH LAYER
   - wheel damping (eased scroll) for the whole page
   - velocity based motion blur across the page, skipped while the
     3D book is on screen so preserve-3d never flattens
   - scroll progress bar + back to top
   - everything switches off under prefers-reduced-motion
   ============================================================ */
(function () {
  var root = document.documentElement;
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  root.style.setProperty("--mblur", "0px");

  /* the page may scroll on <html> or on <body> depending on the CSS */
  function scrollTop() {
    if (typeof window.scrollY === "number") return window.scrollY;
    var se = document.scrollingElement || document.documentElement;
    return se.scrollTop || 0;
  }
  function setScrollTop(y) {
    /* the page uses scroll-behavior: smooth for anchors; our per-frame steps
       must be instant or the animation restarts every frame and never moves */
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, y);
    root.style.scrollBehavior = prev;
  }

  /* ---------- 1. motion blur ---------- */
  if (!reduce) {
    var lastY = scrollTop();
    var velocity = 0;
    var current = 0;
    var raf = null;
    var settle = null;

    function loop() {
      raf = null;
      var y = scrollTop();
      var dy = y - lastY;
      lastY = y;

      velocity = velocity * 0.82 + Math.abs(dy) * 0.18;
      var target = Math.min(3.2, velocity * 0.07);
      current += (target - current) * 0.22;
      if (current < 0.04) current = 0;

      root.style.setProperty("--mblur", current.toFixed(2) + "px");
      if (current > 0.02) raf = requestAnimationFrame(loop);
    }

    window.addEventListener("scroll", function () {
      if (!raf) raf = requestAnimationFrame(loop);

      clearTimeout(settle);
      settle = setTimeout(function () {
        velocity = 0;
        current = 0;
        root.style.setProperty("--mblur", "0px");
        if (raf) { cancelAnimationFrame(raf); raf = null; }
      }, 130);
    }, { passive: true });
  }

  /* ---------- 2. eased wheel scrolling ---------- */
  if (!reduce) {
    var targetY = null;
    var anim = null;
    var idleTimer = null;

    function maxScroll() {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    /* a timer drives the easing: requestAnimationFrame is throttled in some
       browsers and tabs, which would freeze the scroll mid-glide */
    function step() {
      if (targetY === null) { anim = null; return; }
      var cur = scrollTop();
      var d = targetY - cur;
      if (Math.abs(d) < 0.6) {
        setScrollTop(targetY);
        targetY = null;
        anim = null;
        return;
      }
      setScrollTop(cur + d * 0.17);
      anim = setTimeout(step, 16);
    }

    function ownScroll(e) {
      var t = e.target;
      if (t && t.closest && t.closest("[data-native-scroll], .dm-body, .dm-list, .proj, .pdm, .tour2, .modal, textarea, input, select")) return true;
      /* the pinned feature scenes already damp the wheel themselves */
      if (document.querySelector(".slow-chip.on")) return true;
      return false;
    }

    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.metaKey) return;
      if (ownScroll(e)) return;

      e.preventDefault();
      var base = targetY === null ? (scrollTop()) : targetY;
      targetY = Math.max(0, Math.min(maxScroll(), base + e.deltaY * 0.9));

      if (!anim) anim = setTimeout(step, 16);

      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () {
        targetY = null;
        if (anim) { clearTimeout(anim); anim = null; }
      }, 220);
    }, { passive: false });
  }

  /* a single glide used by anchors and the back-to-top button */
  var glideY = null;
  var glideTimer = null;
  function glideTo(y) {
    if (reduce) { window.scrollTo(0, y); return; }
    glideY = Math.max(0, Math.min(document.documentElement.scrollHeight - window.innerHeight, y));
    if (glideTimer) return;
    (function stepGlide() {
      var cur = window.scrollY || 0;
      var d = glideY - cur;
      if (Math.abs(d) < 0.8) {
        window.scrollTo(0, glideY);
        glideY = null;
        glideTimer = null;
        return;
      }
      window.scrollTo(0, cur + d * 0.18);
      glideTimer = setTimeout(stepGlide, 16);
    })();
  }
  window.smoothGlideTo = glideTo;

  /* ---------- 3. progress bar + back to top ---------- */
  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.innerHTML = "<span></span>";
  document.body.appendChild(bar);
  var barFill = bar.firstChild;

  var top = document.createElement("button");
  top.className = "to-top";
  top.setAttribute("aria-label", "Back to top");
  top.innerHTML = '<i class="fas fa-arrow-up"></i>';
  document.body.appendChild(top);
  top.addEventListener("click", function () {
    glideTo(0);
  });

  var paintRaf = null;
  function paint() {
    paintRaf = null;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? (scrollTop()) / h : 0;
    barFill.style.width = Math.max(0, Math.min(1, p)) * 100 + "%";
    top.classList.toggle("on", (scrollTop()) > 620);
  }
  window.addEventListener("scroll", function () {
    if (!paintRaf) paintRaf = requestAnimationFrame(paint);
  }, { passive: true });
  window.addEventListener("resize", paint, { passive: true });
  paint();

  /* ---------- 4. keep the 3D book safe from the blur ---------- */
  try {
    var book = document.querySelector("[data-book]");
    if (book && "IntersectionObserver" in window) {
      new IntersectionObserver(function (rows) {
        rows.forEach(function (r) { root.classList.toggle("book-in-view", r.isIntersecting); });
      }, { rootMargin: "10% 0px 10% 0px" }).observe(book);
    }
  } catch (e) {}

  /* ---------- 5. GPU hints while the page moves ---------- */
  var idle = null;
  window.addEventListener("scroll", function () {
    root.classList.add("is-scrolling");
    clearTimeout(idle);
    idle = setTimeout(function () { root.classList.remove("is-scrolling"); }, 160);
  }, { passive: true });

  /* ---------- 6. smooth anchor links ---------- */
  if (!reduce) {
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#" || id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var top = el.getBoundingClientRect().top + scrollTop() - 70;
      glideTo(Math.max(0, top));
    });
  }
})();
