/* ============================================================
   UNIVERSAL POP
   Anything that looks like a block gets a pop-in on scroll, in both
   directions, with a small stagger between siblings.
   ============================================================ */
(function () {
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (reduce) return;

  /* blocks worth animating — deliberately excludes inputs, nav rows and
     anything that already animates itself */
  var SELECTOR = [
    ".card",
    ".bento > *",
    ".shop-item",
    ".pl-tile",
    ".online-card",
    ".quest-row",
    ".rev-item",
    ".fb-row",
    ".dm-row",
    ".lb-row",
    ".pdm-extra .pdm-tag",
    ".sx-chip",
    ".sx-step",
    ".h-card",
    ".an-kpi",
    ".proj-meta > *",
    ".tour2",
    ".ann",
    ".ad-card",
    ".stat",
    ".tile",
    ".badge-chip"
  ].join(",");

  var io = null;
  function observer() {
    if (io) return io;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          setTimeout(function () { en.target.classList.add("settled"); }, 900);
        } else if (en.boundingClientRect.top > window.innerHeight * 0.35) {
          /* only reset once it is clearly below the fold, so nothing flickers */
          en.target.classList.remove("in");
          en.target.classList.remove("settled");
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -4% 0px" });
    return io;
  }

  function tag(root) {
    var nodes = (root || document).querySelectorAll(SELECTOR);
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.classList.contains("pop-in")) return;
      if (el.hasAttribute("data-reveal")) return;      /* those already animate */
      if (el.closest(".modal-overlay")) return;
      if (el.closest(".sidebar")) return;              /* the sidebar has its own motion */
      if (el.closest(".dm-body, .dm-list")) return;    /* scrolling panels must stay stable */

      el.classList.add("pop-in");

      /* stagger siblings inside the same parent, capped so nothing waits long */
      var parent = el.parentNode;
      var idx = 0;
      if (parent) {
        var sibs = Array.prototype.filter.call(parent.children, function (c) {
          return c.classList && c.classList.contains("pop-in");
        });
        idx = sibs.indexOf(el);
        if (idx < 0) idx = 0;
      }
      el.style.setProperty("--pi", String(Math.min(idx, 6)));

      observer().observe(el);
    });
  }

  function start() {
    tag(document);

    /* store grids, directories, chat rows and dashboards render later */
    if ("MutationObserver" in window) {
      var pending = null;
      new MutationObserver(function () {
        clearTimeout(pending);
        pending = setTimeout(function () { tag(document); }, 120);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
