/* ============================================================
   COMMAND PALETTE — press Ctrl+K (or Cmd+K) and search every
   section, page and shortcut in one box.
   ============================================================ */
(function () {
  var PAGES = [
    { label: "Guides", desc: "Step by step guides", href: "/guides.html", icon: "fa-book-open" },
    { label: "FAQ", desc: "Frequently asked questions", href: "/faq.html", icon: "fa-circle-question" },
    { label: "Blog", desc: "Articles and updates", href: "/blog.html", icon: "fa-newspaper" },
    { label: "About", desc: "What CraftynMC is", href: "/about.html", icon: "fa-circle-info" },
    { label: "Contact", desc: "Discord and email", href: "/contact.html", icon: "fa-envelope" },
    { label: "Privacy & Terms", desc: "Legal pages", href: "/legal.html", icon: "fa-shield-halved" }
  ];

  var EXTRA = {
    earn: ["coins", "reward", "ad", "money"],
    coins: ["wallet", "balance", "transactions"],
    fearlauncher: ["launcher", "download", "apk", "android"],
    "player-lookup": ["players", "search", "directory", "find"],
    skins: ["skin", "3d", "editor"],
    capes: ["cape"],
    "coin-shop": ["shop", "buy", "cosmetics"],
    "daily-rewards": ["daily", "streak", "reward"],
    quests: ["quest", "tasks"],
    leaderboard: ["top", "rank", "ranking"],
    online: ["online", "players", "live"],
    messages: ["chat", "dm", "inbox"],
    plugins: ["store", "download"],
    mods: ["store", "download"],
    resources: ["resource pack", "store"],
    shaders: ["store"],
    "admin-dashboard": ["analytics", "stats", "visitors"],
    profile: ["settings", "customize", "account"]
  };

  var items = [];
  var overlay, input, list, active = 0;

  function collect() {
    items = [];
    document.querySelectorAll(".nav-item").forEach(function (el) {
      var id = el.getAttribute("data-section");
      if (!id) return;
      var label = (el.querySelector("span") || el).textContent.trim();
      var ic = el.querySelector("i");
      items.push({
        kind: "section", id: id, label: label,
        desc: "Open " + label,
        icon: ic ? ic.className : "fas fa-arrow-right",
        keys: [label.toLowerCase(), id].concat(EXTRA[id] || []).join(" ")
      });
    });
    PAGES.forEach(function (p) {
      items.push({
        kind: "page", href: p.href, label: p.label, desc: p.desc,
        icon: "fas " + p.icon,
        keys: (p.label + " " + p.desc).toLowerCase()
      });
    });
  }

  function match(query) {
    var q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 9);
    return items.filter(function (it) {
      return it.keys.indexOf(q) !== -1 || it.label.toLowerCase().indexOf(q) !== -1;
    }).slice(0, 10);
  }

  function render() {
    var results = match(input.value);
    if (!results.length) {
      list.innerHTML = '<div class="cmdk-empty">Nothing matches "' + input.value.replace(/</g, "&lt;") + '"</div>';
      return;
    }
    active = Math.min(active, results.length - 1);
    list.innerHTML = results.map(function (r, i) {
      return '<button class="cmdk-row' + (i === active ? " on" : "") + '" data-i="' + i + '">' +
        '<i class="' + r.icon + '"></i>' +
        '<span class="cmdk-label">' + r.label + '</span>' +
        '<span class="cmdk-desc">' + r.desc + '</span></button>';
    }).join("");
    list.dataset.results = JSON.stringify(results.map(function (r) { return { kind: r.kind, id: r.id, href: r.href }; }));
  }

  function open() {
    collect();
    overlay.classList.add("open");
    document.body.classList.add("cmdk-open");
    input.value = "";
    active = 0;
    render();
    setTimeout(function () { input.focus(); }, 40);
  }

  function close() {
    overlay.classList.remove("open");
    document.body.classList.remove("cmdk-open");
  }

  function choose(i) {
    var results = JSON.parse(list.dataset.results || "[]");
    var r = results[i];
    if (!r) return;
    close();
    if (r.kind === "section" && typeof window.showSection === "function") {
      window.showSection(r.id);
      if (typeof window.closeMobileSidebar === "function") window.closeMobileSidebar();
    } else if (r.href) {
      location.href = r.href;
    }
  }

  function boot() {
    if (document.getElementById("cmdk")) return;

    /* a visible trigger in the sidebar, above the nav */
    var side = document.querySelector(".sidebar");
    if (side) {
      var btn = document.createElement("button");
      btn.id = "cmdkOpen";
      btn.className = "cmdk-trigger";
      btn.type = "button";
      btn.innerHTML = '<i class="fas fa-magnifying-glass"></i><span>Search anything</span><kbd>Ctrl K</kbd>';
      btn.addEventListener("click", open);
      var anchor = side.querySelector(".side-cta") || side.querySelector(".sidebar-header");
      if (anchor && anchor.nextSibling) side.insertBefore(btn, anchor.nextSibling);
      else side.appendChild(btn);
    }

    overlay = document.createElement("div");
    overlay.id = "cmdk";
    overlay.innerHTML =
      '<div class="cmdk-box" role="dialog" aria-label="Search CraftynMC">' +
      '<div class="cmdk-head"><i class="fas fa-magnifying-glass"></i>' +
      '<input id="cmdkInput" type="text" placeholder="Search sections, pages, features…" autocomplete="off" />' +
      '<kbd>Esc</kbd></div><div class="cmdk-list" id="cmdkList"></div></div>';
    document.body.appendChild(overlay);
    input = document.getElementById("cmdkInput");
    list = document.getElementById("cmdkList");

    input.addEventListener("input", function () { active = 0; render(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); active++; render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(0, active - 1); render(); }
      else if (e.key === "Enter") { e.preventDefault(); choose(active); }
      else if (e.key === "Escape") close();
    });
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
      var row = e.target.closest && e.target.closest(".cmdk-row");
      if (row) choose(Number(row.getAttribute("data-i")));
    });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        overlay.classList.contains("open") ? close() : open();
      }
      if (e.key === "Escape" && overlay.classList.contains("open")) close();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
