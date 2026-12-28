/* ============================================================
   COOKIE CONSENT — Google Consent Mode v2 + a plain banner.
   The consent defaults are set in the page <head> (inline) before the
   AdSense script, this file only draws the banner and saves the choice.
   ============================================================ */
(function () {
  "use strict";
  var KEY = "craftyn-consent";
  var banner = null;

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        ad_storage: v,
        ad_user_data: v,
        ad_personalization: v,
        analytics_storage: v
      });
    }
    if (banner) banner.remove();
  }

  function build() {
    banner = document.createElement("div");
    banner.className = "cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookie consent");
    banner.innerHTML =
      '<p><b>Cookies and ads.</b> We use cookies to keep you signed in, and Google AdSense uses them to show and measure ads. You can accept or refuse the advertising cookies. ' +
      '<a href="/legal.html#privacy">Privacy &amp; cookies</a></p>' +
      '<div class="cookie-actions">' +
        '<button type="button" class="cookie-accept" data-consent="granted">Accept ads</button>' +
        '<button type="button" class="cookie-refuse" data-consent="denied">Refuse</button>' +
      '</div>';
    banner.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-consent]");
      if (b) save(b.getAttribute("data-consent"));
    });
    document.body.appendChild(banner);
  }

  function boot() {
    if (stored()) return;
    if (document.querySelector(".cookie-banner")) return;
    build();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
