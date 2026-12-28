/* ============================================================
   BUBBLE REVEAL — UI blocks and buttons rise in with a bouncy
   bubble scale, on scroll and on the first paint after a refresh.
   ============================================================ */
(function () {
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (reduce) return;

  var SELECTOR = [
    ".card", ".stat-card", ".hub-card", ".shop-item", ".pl-tile", ".online-card",
    ".quest-row", ".earn-card", ".act-kpi", ".act-card", ".ad-card",
    ".btn-hero", ".quick-dl", ".side-cta", ".cmdk-trigger", ".deeplink-btn",
    ".nav-item", ".sx-chip", ".tier-badge", ".act-tabs button"
  ].join(",");

  var io = null;
  function observer() {
    if (io) return io;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("bubble-in");
        } else if (en.boundingClientRect.top > window.innerHeight * 0.5) {
          en.target.classList.remove("bubble-in");
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -4% 0px" });
    return io;
  }

  function tag(root) {
    var nodes = (root || document).querySelectorAll(SELECTOR);
    Array.prototype.forEach.call(nodes, function (el, i) {
      if (el.classList.contains("bubble")) return;
      if (el.hasAttribute("data-reveal") || el.classList.contains("pop-in")) return;
      if (el.closest(".modal-overlay, .ann-overlay, .tour-overlay, #cmdk")) return;

      el.classList.add("bubble");
      el.style.setProperty("--bi", String(Math.min(i % 8, 7)));
      observer().observe(el);
    });
  }

  function boot() {
    tag(document);
    if ("MutationObserver" in window) {
      var t = null;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () { tag(document); }, 140);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
