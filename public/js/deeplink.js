/* ============================================================
   DEEP LINKS — every section has its own shareable URL
   #/coins, #/earn, #/plugins ... and a Copy link button that
   puts exactly that URL on the clipboard.
   ============================================================ */
(function () {
  function activeId() {
    var el = document.querySelector(".section.active");
    return el ? el.id : null;
  }

  function hashSection() {
    var m = String(location.hash || "").match(/^#\/?([A-Za-z0-9_-]+)/);
    return m ? m[1] : null;
  }

  function sectionUrl(id) {
    return location.origin + location.pathname + "#/" + id;
  }

  function writeHash(id) {
    if (!id) return;
    var want = "#/" + id;
    if (location.hash === want) return;
    try { history.replaceState(null, "", want); } catch (e) { location.hash = want; }
  }

  /* --- wrap showSection so every switch updates the address bar --- */
  function wrap() {
    if (typeof window.showSection !== "function" || window.showSection.__dl) return;
    var orig = window.showSection;
    window.showSection = function (id) {
      var res = orig.apply(this, arguments);
      if (activeId() === id) writeHash(id);
      return res;
    };
    window.showSection.__dl = true;
  }

  /* --- copy button: one small pill, fixed bottom-right --- */
  function ensureButton() {
    if (document.getElementById("copyLinkBtn")) return;
    var b = document.createElement("button");
    b.id = "copyLinkBtn";
    b.className = "deeplink-btn";
    b.type = "button";
    b.setAttribute("aria-label", "Copy link to this section");
    b.innerHTML = '<i class="fas fa-link"></i><span>Copy link</span>';
    b.addEventListener("click", function () {
      var id = activeId() || "dashboard";
      var url = sectionUrl(id);
      var done = function () {
        b.classList.add("copied");
        b.querySelector("span").textContent = "Copied!";
        if (typeof window.roleToast === "function") window.roleToast("Link copied — share it anywhere.");
        setTimeout(function () {
          b.classList.remove("copied");
          b.querySelector("span").textContent = "Copy link";
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () { fallback(url, done); });
      } else fallback(url, done);
    });
    document.body.appendChild(b);
  }

  function fallback(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    done();
  }

  /* --- opening a shared link lands on that section --- */
  function applyHash() {
    var id = hashSection();
    if (!id) return;
    var target = document.getElementById(id);
    if (!target || !target.classList.contains("section")) return;
    if (activeId() === id) return;
    if (typeof window.showSection === "function") window.showSection(id);
  }

  window.addEventListener("hashchange", applyHash);

  function boot() {
    wrap();
    ensureButton();

    /* after login the app opens the dashboard — if the URL asked for another
       section, honour it instead */
    var pending = hashSection();
    if (pending && pending !== "dashboard") {
      var tries = 0;
      var t = setInterval(function () {
        tries++;
        var el = document.getElementById(pending);
        var loggedIn = !!localStorage.getItem("token");
        if (loggedIn && el) { applyHash(); clearInterval(t); }
        if (tries > 40) clearInterval(t);
      }, 250);
    }

    setTimeout(applyHash, 800);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
