/* CraftynMC — click popunder gate
 * ------------------------------------------------------------------
 * Opens ONE ad tab per 10 real clicks. Nothing loads on page view, so
 * there is no popunder hijacking every click.
 *
 * Rules:
 *  - only counts real user clicks (isTrusted), never synthetic ones
 *  - ignores clicks inside the sidebar, forms, modals, the download
 *    button and anything marked data-no-ad
 *  - at most one tab per 10 clicks, at most 3 per page view
 *  - never two tabs inside 30 seconds
 *  - the tab is opened inside the click handler, so browsers allow it
 */
(function () {
  "use strict";
  if (window.__flClickPopunder) return;
  window.__flClickPopunder = true;

  var AD_URL = "https://affectionatestorage.com/bk3cVG0/P.3/pEvEbqmuV/JXZPDk0t3vNJTmAE2RNFz/Eh3/LGT/c-1pMSDEY/3jMsjUEw";

  var EVERY = 10;          // one ad per 10 clicks
  var MAX_PER_PAGE = 3;    // never more than three per page view
  var COOLDOWN_MS = 30000; // never two tabs inside 30s

  var clicks = 0, opened = 0, lastAt = 0;

  function blocked(el) {
    while (el && el !== document.body) {
      var tag = (el.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return true;
      if (el.id === "sidebar" || (el.classList && el.classList.contains("sidebar"))) return true;
      if (el.getAttribute && el.getAttribute("data-no-ad") !== null) return true;
      if (el.id && /download/i.test(el.id)) return true;
      if (el.classList && (el.classList.contains("modal") || el.classList.contains("modal-overlay"))) return true;
      el = el.parentNode;
    }
    return false;
  }

  function fire() {
    if (opened >= MAX_PER_PAGE) return;
    var now = Date.now();
    if (now - lastAt < COOLDOWN_MS) return;
    lastAt = now;
    opened++;
    try {
      var w = window.open(AD_URL, "_blank", "noopener,noreferrer");
      if (w) w.opener = null;
    } catch (e) {}
  }

  document.addEventListener("click", function (e) {
    if (e.isTrusted === false) return;
    if (blocked(e.target)) return;
    clicks++;
    // tiny status hook so the count can be inspected from the console
    window.__flClickCount = clicks;
    if (clicks % EVERY === 0) fire();
  }, true);
})();
