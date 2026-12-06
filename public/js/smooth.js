/* ============================================================
   BUTTER SMOOTH LAYER
   - velocity based motion blur on the heavy scroll layers
   - GPU hints while scrolling, removed when idle
   - respects prefers-reduced-motion
   ============================================================ */
(function () {
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  var root = document.documentElement;

  /* ---------- 1. motion blur ---------- */
  var BLUR_TARGETS = ".pin-visual, .h-track, .sx-stats, .sx-auth";
  var layers = [];
  function collect() {
    layers = Array.prototype.slice.call(document.querySelectorAll(BLUR_TARGETS));
  }

  if (!reduce) {
    var lastY = window.scrollY || 0;
    var velocity = 0;
    var current = 0;
    var raf = null;

    function loop() {
      raf = null;
      var y = window.scrollY || 0;
      var dy = y - lastY;
      lastY = y;

      /* smoothed velocity: fast flicks blur, gentle scrolls stay crisp */
      velocity = velocity * 0.82 + Math.abs(dy) * 0.18;
      var target = Math.min(2.2, velocity * 0.06);
      current += (target - current) * 0.22;
      if (current < 0.04) current = 0;

      root.style.setProperty("--mblur", current.toFixed(2) + "px");

      if (current > 0.02) raf = requestAnimationFrame(loop);
    }

    var settle = null;
    window.addEventListener("scroll", function () {
      if (!raf) raf = requestAnimationFrame(loop);
      /* whatever the frame loop does, text is crisp again shortly after the
         last scroll — some browsers throttle rAF when the tab is idle */
      clearTimeout(settle);
      settle = setTimeout(function () {
        velocity = 0;
        current = 0;
        root.style.setProperty("--mblur", "0px");
        if (raf) { cancelAnimationFrame(raf); raf = null; }
      }, 140);
    }, { passive: true });

    /* ---------- 2. GPU hints only while the page is moving ---------- */
    var idle = null;
    window.addEventListener("scroll", function () {
      root.classList.add("is-scrolling");
      clearTimeout(idle);
      idle = setTimeout(function () { root.classList.remove("is-scrolling"); }, 160);
    }, { passive: true });
  }

  /* ---------- 3. keep measurements fresh ---------- */
  function boot() {
    collect();
    root.style.setProperty("--mblur", "0px");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("load", collect);
  window.addEventListener("resize", collect, { passive: true });

  /* the app swaps sections with display:none — re-collect after a switch */
  var originalShow = window.showSection;
  if (typeof originalShow === "function") {
    window.showSection = function () {
      var out = originalShow.apply(this, arguments);
      setTimeout(collect, 60);
      return out;
    };
  }
})();
