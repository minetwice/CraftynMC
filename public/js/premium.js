/* ============================================================
   PREMIUM LAYER — adapted from the "agency polish" brief to this
   plain-JS stack (no React/Framer here).
   - sliding active pill in the sidebar (spring, transform only)
   - page transitions: exit fade/slide -> enter fade+rise
   - count-up numbers when they scroll into view
   - ESC closes every overlay
   - sidebar collapse with a spring width
   Everything respects prefers-reduced-motion.
   ============================================================ */
(function () {
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  /* ---------------- 1. sliding active pill ---------------- */
  var pill = null;
  function ensurePill() {
    if (pill && document.body.contains(pill)) return pill;
    var firstNav = document.querySelector(".nav-item");
    if (!firstNav) return null;
    var parent = firstNav.parentNode;
    if (parent && getComputedStyle(parent).position === "static") parent.style.position = "relative";
    pill = document.createElement("span");
    pill.className = "nav-pill";
    pill.setAttribute("aria-hidden", "true");
    parent.insertBefore(pill, parent.firstChild);
    return pill;
  }

  function movePill() {
    var p = ensurePill();
    if (!p) return;
    var active = document.querySelector(".nav-item.active");
    if (!active) { p.style.opacity = "0"; return; }
    p.style.opacity = "1";
    p.style.height = active.offsetHeight + "px";
    p.style.transform = "translate3d(0," + active.offsetTop + "px,0)";
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".nav-item")) setTimeout(movePill, 30);
  });
  window.addEventListener("resize", movePill);

  /* ---------------- 2. page transitions ---------------- */
  function wrapShowSection() {
    if (typeof window.showSection !== "function" || window.showSection.__premium) return;
    var original = window.showSection;
    window.showSection = function (id) {
      var current = document.querySelector(".section.active");
      if (reduce || !current || current.id === id) {
        var out = original.apply(this, arguments);
        setTimeout(function () { movePill(); enterSection(document.getElementById(id)); }, 20);
        return out;
      }

      current.classList.add("page-exit");
      var self = this, args = arguments;
      setTimeout(function () {
        current.classList.remove("page-exit");
        original.apply(self, args);
        enterSection(document.getElementById(id));
        movePill();
      }, 170);
    };
    window.showSection.__premium = true;
  }

  function enterSection(el) {
    if (!el || reduce) return;
    el.classList.remove("page-enter");
    void el.offsetWidth;              /* restart the animation */
    el.classList.add("page-enter");
    setTimeout(function () { el.classList.remove("page-enter"); }, 420);
  }

  /* ---------------- 3. count-up numbers ---------------- */
  function countUp(el) {
    if (el.dataset.counted === "1") return;
    var raw = (el.textContent || "").replace(/[^0-9.]/g, "");
    var target = parseFloat(raw);
    if (!isFinite(target) || target <= 0) return;
    el.dataset.counted = "1";
    if (reduce) return;
    var start = performance.now();
    var dur = 900;
    var prefix = (el.textContent.match(/^[^0-9]*/) || [""])[0];
    function step(t) {
      var k = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = prefix + Math.round(target * eased).toLocaleString("en-IN");
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function watchNumbers() {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.4 });
    document.querySelectorAll(".stat-num, .kpi-value, .sx-stat b, #dashCoins, #walletCoins").forEach(function (el) { io.observe(el); });
  }

  /* ---------------- 4. ESC closes overlays ---------------- */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    ["projOverlay", "pdmOverlay", "reportModal", "gateModal", "adminLoginModal", "emailCodeBox"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (el.classList.contains("active") || el.classList.contains("open") || (el.hidden === false && el.classList.contains("gate-inline"))) {
        el.classList.remove("active", "open");
        if (id === "reportModal" && typeof window.closeReport === "function") window.closeReport();
      }
    });
  });

  /* ---------------- 5. sidebar collapse ---------------- */
  window.premiumToggleSidebar = function () {
    document.body.classList.toggle("sidebar-collapsed");
    setTimeout(movePill, 260);
  };

  /* ---------------- boot ---------------- */
  function boot() {
    wrapShowSection();
    setTimeout(movePill, 400);
    setTimeout(movePill, 1200);
    watchNumbers();
    var mo = new MutationObserver(function () { movePill(); });
    var nav = document.querySelector(".sidebar");
    if (nav) mo.observe(nav, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
