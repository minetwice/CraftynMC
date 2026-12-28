const API = "";
let currentUser = null, currentSection = "authView";

function syncNavBackdrop() {
  const sb = document.getElementById("sidebar");
  const bd = document.getElementById("navBackdrop");
  const open = !!(sb && sb.classList.contains("mobile-open"));
  if (bd) {
    bd.classList.toggle("show", open);
    // inline fallback so a stuck transition can never leave the veil on screen
    bd.style.opacity = open ? "1" : "0";
    bd.style.visibility = open ? "visible" : "hidden";
    bd.style.pointerEvents = open ? "auto" : "none";
  }
  document.body.classList.toggle("nav-open", open);
}

function closeMobileSidebar() {
  const sb = document.getElementById("sidebar");
  if (!sb) return;
  sb.classList.remove("mobile-open");
  syncNavBackdrop();
}

function toggleSidebarCollapse() {
  const sb = document.getElementById("sidebar");
  if (!sb) return;

  // On smaller screens, toggle mobile drawer mode
  if (window.innerWidth <= 1024) {
    sb.style.display = "flex";
    sb.classList.toggle("mobile-open");
    syncNavBackdrop();
  } else {
    // On desktop screens, toggle sidebar collapsed mode
    sb.style.display = "flex";
    document.body.classList.toggle("sidebar-collapsed");
  }
}

function toggleMobileSidebar() {
  toggleSidebarCollapse();
}

window.closeMobileSidebar = closeMobileSidebar;

// Close the drawer if the viewport grows into desktop layout
window.addEventListener("resize", () => {
  if (window.innerWidth > 1024) closeMobileSidebar();
});

function updateFileNameLabel(input, labelId) {
  const lbl = document.getElementById(labelId);
  if (!lbl) return;
  if (input.files && input.files[0]) {
    lbl.innerHTML = `<i class="fas fa-file-check" style="font-size:20px;color:var(--forest)"></i><span style="color:var(--forest)">${input.files[0].name}</span>`;
  }
}

function selectModelFormat(model) {
  const input = document.getElementById("skinModel");
  const steveBtn = document.getElementById("pickModelSteve");
  const alexBtn = document.getElementById("pickModelAlex");

  if (input) input.value = model;

  if (model === "slim") {
    if (alexBtn) alexBtn.classList.add("active");
    if (steveBtn) steveBtn.classList.remove("active");
  } else {
    if (steveBtn) steveBtn.classList.add("active");
    if (alexBtn) alexBtn.classList.remove("active");
  }

  // Persist local selection across reloads
  localStorage.setItem("selectedSkinModel", model);
  const info = JSON.parse(localStorage.getItem("userInfo") || "{}");
  info.skinModel = model;
  localStorage.setItem("userInfo", JSON.stringify(info));

  // Sync model selection to server if user is logged in
  const token = getToken();
  if (token) {
    fetch(API + "/api/skin/model", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ model: model })
    }).catch(err => console.warn("[skin-model] failed to sync to server", err));
  }

  if (typeof window.refreshSkinViewer === "function") window.refreshSkinViewer();
  if (typeof window.refreshCapeViewer === "function") window.refreshCapeViewer();
  if (typeof window.refreshCosmeticsViewer === "function") window.refreshCosmeticsViewer();
}

function toggle3DCosmetic(type) {
  if (typeof window.toggleCosmeticItem === "function") {
    window.toggleCosmeticItem(type);
  }
}


/* ============================================================
   Roles — members never reach an admin panel
   ============================================================ */
var ADMIN_SECTIONS = ["admin-dashboard", "admin-users", "admin-bans", "admin-assets", "admin-settings"];

function currentUserInfo() {
  try { return JSON.parse(localStorage.getItem("userInfo") || "{}") || {}; } catch (e) { return {}; }
}

function isAdminNow() {
  return isAdminUser(currentUserInfo());
}

function canAccessSection(id) {
  if (ADMIN_SECTIONS.indexOf(id) === -1) return true;
  return isAdminNow();
}

function roleToast(text) {
  var el = document.getElementById("roleToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "roleToast";
    el.className = "role-toast";
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(el.__t);
  el.__t = setTimeout(function () { el.classList.remove("show"); }, 2600);
}


/* the admin panel stays shut until the security code is entered once per tab */
var ADMIN_UNLOCK_HOURS = 168; /* a week */

function adminUnlocked() {
  try {
    if (sessionStorage.getItem("adminUnlocked") === "1") return true;
    var at = Number(localStorage.getItem("adminUnlockedAt") || 0);
    if (!at) return false;
    return (Date.now() - at) < ADMIN_UNLOCK_HOURS * 60 * 60 * 1000;
  } catch (e) { return false; }
}
function markAdminUnlocked() {
  try { sessionStorage.setItem("adminUnlocked", "1"); } catch (e) {}
  try { localStorage.setItem("adminUnlockedAt", String(Date.now())); } catch (e) {}
}

function applyRoleToUi() {
  var adminRole = isAdminNow();
  var unlocked = adminRole && adminUnlocked();
  var admin = unlocked;
  document.body.setAttribute("data-role", admin ? "admin" : "member");

  var nav = document.getElementById("adminNav");
  if (nav) nav.style.display = admin ? "" : "none";

  var roleEl = document.getElementById("userRole");
  if (roleEl) {
    var info = currentUserInfo();
    roleEl.textContent = adminRole
      ? (info.role === "superadmin" ? "Super Admin" : "Administrator")
      : "Member";
    roleEl.title = adminRole && !unlocked ? "Security code needed" : "";
  }

  /* members cannot keep an admin panel open */
  if (!admin) {
    Array.prototype.forEach.call(document.querySelectorAll(".section.active[id^='admin-']"), function (sec) {
      sec.classList.remove("active");
      var dash = document.getElementById("dashboard");
      if (dash) dash.classList.add("active");
    });
  }
}

function isAdminUser(u) { return u && (u.role === "admin" || u.role === "superadmin" || u.username === "Twicefear"); }
function getToken() { return localStorage.getItem("token"); }
function setToken(t) { localStorage.setItem("token", t); }
function clearToken() { localStorage.removeItem("token"); localStorage.removeItem("userInfo"); }
function showMsg(el, text, ok) { el.textContent = text; el.className = "msg " + (ok ? "ok" : "error"); }

function createParticles() {
  const c = document.getElementById("particles");
  c.innerHTML = "";
  for (let i = 0; i < 35; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    p.style.left = Math.random() * 100 + "%";
    p.style.animationDelay = Math.random() * 15 + "s";
    p.style.animationDuration = (12 + Math.random() * 10) + "s";
    c.appendChild(p);
  }
}

document.querySelectorAll(".nav-item[data-section]").forEach(item => {
  item.addEventListener("click", () => {
    showSection(item.dataset.section);
    document.querySelectorAll(".nav-item").forEach(i => i.classList.remove("active"));
    item.classList.add("active");
    // Close sidebar on mobile upon navigation
    closeMobileSidebar();
  });
});


/* ============================================================
   Leaderboard + Earn panels
   ============================================================ */

function fmtNum(n) {
  return Number(n || 0).toLocaleString("en-IN");
}

function fmtTime(sec) {
  var s = Math.max(0, Math.round(Number(sec) || 0));
  var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (h) return h + "h " + m + "m";
  if (m) return m + "m";
  return s + "s";
}

var lbData = null;
var lbBoard = "coins";
var lbTimer = null;

function lbGrade(place) {
  if (place === 1) return { cls: "gold", label: "Gold" };
  if (place === 2) return { cls: "silver", label: "Silver" };
  if (place === 3) return { cls: "bronze", label: "Bronze" };
  if (place <= 10) return { cls: "elite", label: "Elite" };
  if (place <= 25) return { cls: "rising", label: "Rising" };
  return { cls: "steady", label: "Steady" };
}

function lbValue(value, unit) {
  return unit === "seconds" ? fmtTime(value) : fmtNum(value) + " coins";
}

function lbPrizeFor(place) {
  var prizes = (lbData && lbData.prizes) || [1000, 500, 100];
  return prizes[place - 1] || 0;
}

function lbStartCountdown() {
  if (lbTimer) clearInterval(lbTimer);
  var el = document.getElementById("lbReset");
  if (!el || !lbData || !lbData.seasonEndsAt) return;

  function tick() {
    var left = new Date(lbData.seasonEndsAt).getTime() - Date.now();
    if (left <= 0) { el.innerHTML = '<i class="fas fa-rotate"></i> resetting...'; return; }
    var d = Math.floor(left / 86400000);
    var h = Math.floor((left % 86400000) / 3600000);
    var m = Math.floor((left % 3600000) / 60000);
    el.innerHTML = '<i class="fas fa-hourglass-half"></i> resets in ' +
      (d ? d + "d " : "") + h + "h " + m + "m";
  }
  tick();
  lbTimer = setInterval(tick, 30000);
}

function lbRenderBoard(key) {
  lbBoard = key;
  if (!lbData) return;

  var boards = lbData.boards || [];
  var board = null;
  for (var i = 0; i < boards.length; i++) if (boards[i].board === key) board = boards[i];
  if (!board && boards.length) board = boards[0];

  var unit = board && board.unit === "seconds" ? "seconds" : "coins";
  var top = (board && board.top) || [];

  var title = document.getElementById("lbTitle");
  var sub = document.getElementById("lbSub");
  if (title) title.textContent = key === "online" ? "Most time on FearLauncher" : "Most coins earned";
  if (sub) {
    sub.textContent = key === "online"
      ? "Seconds logged in the launcher this season — play time, not balance."
      : "Only coins earned this week count — older balance is ignored.";
  }

  /* podium: 2nd, 1st, 3rd — with the player's head, a medal and the prize */
  var podium = document.getElementById("lbPodium");
  if (podium) {
    var order = [1, 0, 2];
    var MEDALS = { 1: "fa-crown", 2: "fa-medal", 3: "fa-medal" };
    podium.innerHTML = order.map(function (i) {
      var p = top[i];
      var place = i + 1;
      var g = lbGrade(place);
      var prize = lbPrizeFor(place);
      var face = p ? plFaceHtml(p) : "";
      return '<div class="podium-card place-' + place + (place === 1 ? " first" : "") + '">' +
        '<span class="podium-crown"><i class="fas ' + (MEDALS[place] || "fa-medal") + '"></i></span>' +
        '<span class="podium-face">' + face + '</span>' +
        '<span class="rank">' + place + '</span>' +
        '<span class="who">' + (p ? (p.displayName || p.username) : "Open spot") + '</span>' +
        '<span class="val">' + (p ? lbValue(p.value, unit) : "0") + '</span>' +
        '<span class="grade ' + g.cls + '">' + g.label + '</span>' +
        '<span class="prize">' + (prize ? "+" + fmtNum(prize) + " coins" : "no prize") + '</span>' +
        '</div>';
    }).join("");
  }

  /* rows 4+ */
  var list = document.getElementById("lbList");
  if (!list) return;
  var rest = top.slice(3);
  if (!rest.length) {
    list.innerHTML = '<div class="search-empty">The board is empty — earn coins this week to take a spot.</div>';
    return;
  }
  var max = 1;
  top.forEach(function (t) { if ((t.value || 0) > max) max = t.value; });

  list.innerHTML = rest.map(function (p, i) {
    var place = i + 4;
    var g = lbGrade(place);
    var pct = Math.round(((p.value || 0) / max) * 100);
    return '<div class="lb-row">' +
      '<span class="pos">' + place + '</span>' +
      '<span class="lb-face">' + plFaceHtml(p) + '</span>' +
      '<span class="who">' + (p.displayName || p.username) + '<span class="grade ' + g.cls + '">' + g.label + '</span></span>' +
      '<span class="bar"><span style="width:' + pct + '%"></span></span>' +
      '<span class="val">' + lbValue(p.value, unit) + '</span></div>';
  }).join("");
}

var lbWinnerBoard = "coins";

function lbRenderWinners() {
  var box = document.getElementById("lbWinners");
  if (!box) return;
  var seasons = (lbData && lbData.pastSeasons) || [];
  if (!seasons.length) {
    box.innerHTML = '<div class="search-empty">No season has finished yet — the first winner appears at the end of this week.</div>';
    return;
  }

  var key = lbWinnerBoard || "coins";
  var label = key === "online" ? "FearLauncher time" : "Coins earned";
  var html = "";

  seasons.slice(0, 6).forEach(function (season) {
    var boards = season.boards || {};
    var winners = boards[key] || [];
    if (!winners.length) return;
    var lines = winners.slice(0, 3).map(function (w) {
      var g = lbGrade(w.place || 1);
      var val = key === "online" ? fmtTime(w.coins || 0) : fmtNum(w.coins || 0) + " coins";
      return '<div class="winner-line"><span class="place">' + (w.place || "?") + '</span>' +
        '<span class="name">' + (w.username || "—") + '</span>' +
        '<span class="grade ' + g.cls + '">' + g.label + '</span>' +
        '<span class="prize-amt">+' + fmtNum(w.prize || 0) + ' · ' + val + '</span></div>';
    }).join("");

    html += '<div class="winners-season">' +
      '<span class="when">Season ' + (season.season || "—") + '</span>' +
      '<h4>' + (season.range || season.week || "") + '</h4>' +
      '<div class="winners-boards"><div class="winners-board"><div class="bt">' + label + '</div>' +
      lines + '</div></div></div>';
  });

  box.innerHTML = html || '<div class="search-empty">No season has finished on this board yet.</div>';
}

async function loadLeaderboard() {
  var list = document.getElementById("lbList");
  if (list && !lbData) list.innerHTML = '<div class="search-empty">Loading standings...</div>';
  try {
    var r = await fetch(API + "/api/leaderboard");
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "Failed");
    lbData = data;

    var seasonEl = document.getElementById("lbSeason");
    if (seasonEl && data.season) seasonEl.innerHTML = '<i class="fas fa-calendar"></i> season ' + data.season;

    var weekEl = document.getElementById("lbWeek");
    if (weekEl && data.weekStart) {
      var d = new Date(data.weekStart);
      weekEl.textContent = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    }

    lbStartCountdown();
    lbRenderBoard(lbBoard || "coins");
    lbRenderWinners();
  } catch (e) {
    if (list) list.innerHTML = '<div class="search-empty">Could not load the board — try again in a moment.</div>';
  }
}

document.addEventListener("click", function (e) {
  var wtab = e.target.closest && e.target.closest(".lb-winner-tab");
  if (wtab) {
    document.querySelectorAll(".lb-winner-tab").forEach(function (t) { t.classList.remove("on"); });
    wtab.classList.add("on");
    lbWinnerBoard = wtab.getAttribute("data-wboard");
    lbRenderWinners();
    return;
  }
  var tab = e.target.closest && e.target.closest(".lb-tab");
  if (!tab) return;
  document.querySelectorAll(".lb-tab").forEach(function (t) { t.classList.remove("active"); });
  tab.classList.add("active");
  lbRenderBoard(tab.getAttribute("data-board"));
});

async function loadEarn() {
  var token = getToken();
  var adBtn = document.getElementById("earnAdBtn");
  var adText = document.getElementById("earnAdText");
  var adAmt = document.getElementById("earnAdAmt");
  var refCode = document.getElementById("earnRefCode");
  var refStats = document.getElementById("earnRefStats");
  if (!token) return;

  try {
    var ar = await fetch(API + "/api/coins/ad-status", { headers: { Authorization: "Bearer " + token } });
    var ad = await ar.json();
    if (ar.ok) {
      if (adAmt) adAmt.textContent = "+" + fmtNum(ad.coinsPerAd) + " per ad";
      if (adText) {
        adText.textContent = fmtNum(ad.coinsPerAd) + " coins per ad — up to " +
          (ad.dailyLimit || 0) + " ads a day.";
      }
      if (adBtn) {
        adBtn.disabled = !!ad.cooldownSeconds || (ad.watchedToday || 0) >= (ad.dailyLimit || 0) || !!ad.adFree;
        adBtn.innerHTML = ad.adFree
          ? '<i class="fas fa-check"></i> Ad-free pass active'
          : (ad.cooldownSeconds ? '<i class="fas fa-clock"></i> Wait ' + ad.cooldownSeconds + "s" : '<i class="fas fa-gift"></i> Claim bonus');
      }

      /* the big ad board */
      var w = document.getElementById("adWatched");
      var lim = document.getElementById("adLimit");
      var cd = document.getElementById("adCooldown");
      var st = document.getElementById("adStreak");
      var bar = document.getElementById("adBar");
      var bigBtn = document.getElementById("adWatchBtn");
      var per = ad.coinsPerAd || 50;

      if (w) w.textContent = ad.watchedToday || 0;
      if (lim) lim.textContent = ad.dailyLimit || 0;
      if (cd) cd.textContent = ad.cooldownSeconds ? "next in " + ad.cooldownSeconds + "s" : "ready now";
      if (st) st.textContent = ad.adStreak || 0;
      if (bar) {
        var pct = ad.dailyLimit ? Math.min(100, ((ad.watchedToday || 0) / ad.dailyLimit) * 100) : 0;
        bar.style.width = pct + "%";
      }
      if (bigBtn) {
        var capped = (ad.watchedToday || 0) >= (ad.dailyLimit || 0);
        bigBtn.disabled = !!ad.cooldownSeconds || capped || !!ad.adFree;
        bigBtn.innerHTML = ad.adFree
          ? '<i class="fas fa-check"></i> Ad-free pass active'
          : capped
            ? '<i class="fas fa-clock"></i> Daily limit done — come back tomorrow'
            : (ad.cooldownSeconds
                ? '<i class="fas fa-hourglass-half"></i> Wait ' + ad.cooldownSeconds + "s"
                : '<i class="fas fa-gift"></i> Claim ' + fmtNum(per) + ' coins');
      }
    }
  } catch (e) { /* silent: panel still works for streak + referral */ }

  try {
    var rr = await fetch(API + "/api/referral", { headers: { Authorization: "Bearer " + token } });
    var ref = await rr.json();
    if (rr.ok) {
      if (refCode) refCode.textContent = ref.code || "—";
      if (refStats) refStats.textContent = (ref.referralCount || 0) + " invited · " + fmtNum(ref.coinsEarned || 0) + " coins earned";
      var refAmt = document.getElementById("earnRefAmt");
      if (refAmt) refAmt.textContent = "+" + fmtNum(ref.reward || 200) + " per friend";
    }
  } catch (e) { /* ignore */ }
}

function coinPop(x, y, amount) {
  var el = document.createElement("div");
  el.className = "coin-pop";
  el.textContent = "+" + fmtNum(amount);
  el.style.left = Math.max(8, x - 20) + "px";
  el.style.top = Math.max(8, y - 30) + "px";
  document.body.appendChild(el);
  setTimeout(function () { el.remove(); }, 1300);
}

document.addEventListener("click", async function (e) {
  var btn = e.target.closest && e.target.closest("#earnAdBtn, #adWatchBtn");
  if (!btn) return;
  var msg = document.getElementById("earnMsg") || document.getElementById("adMsg");
  var bigMsg = document.getElementById("adMsg");
  var token = getToken();
  if (!token) return;
  btn.disabled = true;
  try {
    var r = await fetch(API + "/api/coins/watch-ad", { method: "POST", headers: { Authorization: "Bearer " + token } });
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "Could not credit the reward.");
    if (data.coins != null) {
      document.getElementById("dashCoins").textContent = data.coins;
      var wallet = document.getElementById("coinsBalance");
      if (wallet) wallet.textContent = data.coins;
    }
    var credited = data.coinsPerAd || data.amount || 50;
    var r2 = btn.getBoundingClientRect();
    coinPop(r2.left + r2.width / 2, r2.top, credited);

    if (msg) { msg.className = "msg success"; msg.textContent = "+" + fmtNum(credited) + " coins added to your wallet."; }
    if (bigMsg && bigMsg !== msg) { bigMsg.className = "msg success"; bigMsg.textContent = "+" + fmtNum(credited) + " coins added to your wallet."; }
    loadEarn();
  } catch (err) {
    if (msg) { msg.className = "msg error"; msg.textContent = err.message || "Could not credit the reward."; }
    btn.disabled = false;
  }
});


/* ---------------- guest mode ----------------
   The login page shows on every visit while signed out, but a visitor may
   press Skip and browse the store and download free assets. */
window.guestSkip = function () {
  window.__guest = true;
  var sb = document.getElementById("sidebar");
  if (sb) sb.style.display = "";
  var u = document.getElementById("dashUsername");
  if (u) u.textContent = "Guest";
  var r = document.getElementById("userRole");
  if (r) r.textContent = "Browsing without an account";
  var av = document.getElementById("userAvatar");
  if (av) av.textContent = "G";
  showSection(initialSectionFromUrl());
};


/* The section named in the URL — #/coins or /plugins — so a refresh stays
   where the visitor was instead of jumping back to the dashboard. */
function initialSectionFromUrl() {
  try {
    var h = String(location.hash || "").replace(/^#\/?/, "").split("?")[0];
    if (h) {
      var el = document.getElementById(h);
      if (el && el.classList.contains("section") && canAccessSection(h)) return h;
    }
    var parts = String(location.pathname || "/").split("/").filter(Boolean);
    if (parts.length) {
      var seg = decodeURIComponent(parts[0]).toLowerCase();
      if (seg === "player") seg = "player-lookup";
      if (seg !== "index.html" && !/\.html?$/i.test(seg)) {
        var t = document.getElementById(seg);
        if (t && t.classList.contains("section") && canAccessSection(seg)) return seg;
      }
    }
  } catch (e) {}
  return "dashboard";
}

function showSection(sectionId) {
  if (!canAccessSection(sectionId)) {
    roleToast("This panel is for admins only.");
    return;
  }
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  const t = document.getElementById(sectionId);
  if (t) { t.classList.add("active"); currentSection = sectionId; }
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.section === sectionId));
  if (sectionId === "daily-rewards") render10DayRewards();
  if (sectionId === "coins") loadTransactions();
  if (sectionId === "profile") loadCustomization();
  if (sectionId === "player-lookup") loadPlayers(1, plSort);
  if (sectionId === "messages") { loadInbox(); if (dmActive) dmLoadThread(dmActive); }
  if (sectionId === "leaderboard") loadLeaderboard();
  if (sectionId === "earn") { loadEarn(); renderEarnOffer(); }
  if (sectionId === "admin-dashboard") { loadAnalytics(); loadActivity(7); }
  if (sectionId === "admin-feedback") { loadFeedback(1); loadReports(); }
  if (sectionId === "quests") loadQuests();
  if (sectionId === "online") { loadOnline(); startOnlineRefresh(); }
  if (sectionId === "admin-users") loadUsersList();
  if (sectionId === "admin-bans") loadBanList();
  if (sectionId === "admin-assets") loadAdminAssets();
  if (["mods", "plugins", "resources", "shaders", "fearlauncher"].includes(sectionId)) loadPublicAssets(sectionId);
  if (typeof window.__profile3dOnSection === "function") window.__profile3dOnSection(sectionId);
}
window.showSection = showSection;

document.getElementById("loginBtn").onclick = async () => {
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  const msg = document.getElementById("loginMsg");
  try {
    const r = await fetch(API + "/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const data = await r.json();

    /* admins must add the security code before the server signs them in */
    if (data && data.codeRequired) {
      pendingLogin = { username: username, password: password };
      showMsg(msg, data.error || "Security code required.", true);
      showSection("authView");
      var gi0 = document.getElementById("gateInline");
      if (gi0) {
        gi0.hidden = false;
        var codeEl0 = document.getElementById("gateInlineCode");
        if (codeEl0) { codeEl0.value = ""; codeEl0.focus(); }
        var gmsg0 = document.getElementById("gateInlineMsg");
        if (gmsg0) { gmsg0.className = "msg"; gmsg0.textContent = data.error || "Enter the security code to continue."; }
      }
      return;
    }

    if (!r.ok) return showMsg(msg, data.error || "Login failed", false);
    setToken(data.token); if (data.user) { localStorage.setItem("userInfo", JSON.stringify(data.user)); currentUser = data.user; }

    var isAdminAccount = data.user && (data.user.role === "admin" || data.user.role === "superadmin");
    if (isAdminAccount) {
      /* password is right — now ask for the security code, right here */
      try { sessionStorage.removeItem("adminUnlocked"); } catch (e) {}
      try { localStorage.removeItem("adminUnlockedAt"); } catch (e) {}
      showMsg(msg, "Password confirmed. Enter the security code below.", true);
      var gi = document.getElementById("gateInline");
      if (gi) {
        gi.hidden = false;
        var codeEl = document.getElementById("gateInlineCode");
        if (codeEl) { codeEl.value = ""; codeEl.focus(); }
        var gmsg = document.getElementById("gateInlineMsg");
        if (gmsg) { gmsg.className = "msg"; gmsg.textContent = ""; }
      }
      return;
    }

    var looksLikeAdminName = /^twicefear$/i.test(String(data.user && data.user.username || ""));
    if (looksLikeAdminName && !isAdminAccount) {
      showMsg(msg, "Signed in, but this account is not an admin on the server. Ask the owner to set role = admin.", false);
      setTimeout(loadDashboard, 1600);
      return;
    }

    showMsg(msg, "Login successful!", true); setTimeout(loadDashboard, 400);
  } catch (e) { showMsg(msg, "Network error", false); }
};

document.getElementById("registerBtn").onclick = async () => {
  const username = document.getElementById("regUsername").value.trim();
  const password = document.getElementById("regPassword").value;
  const msg = document.getElementById("registerMsg");
  try {
    const r = await fetch(API + "/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Failed", false);
    setToken(data.token); if (data.user) { localStorage.setItem("userInfo", JSON.stringify(data.user)); currentUser = data.user; }
    showMsg(msg, "Account created!", true); setTimeout(loadDashboard, 400);
  } catch (e) { showMsg(msg, "Network error", false); }
};

document.getElementById("logoutBtn").onclick = async () => {
  const token = getToken(); const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
  if (isAdminUser(userInfo) && token) { try { await fetch(API + "/admin/logout", { method: "POST", headers: { Authorization: "Bearer " + token } }) } catch (e) { } }
  clearToken(); currentUser = null;
  document.getElementById("authView").classList.add("active");
  document.querySelectorAll(".section:not(#authView)").forEach(s => s.classList.remove("active"));
  document.getElementById("sidebar").style.display = "none";
  document.getElementById("adminNav").style.display = "none";
  document.body.setAttribute("data-role", "guest");
};


/* ============================================================
   Real counters — dashboard tiles + landing strip.
   Nothing is invented: if a count cannot be read, it shows "—".
   ============================================================ */
var publicStats = null;

function paintStats(counts) {
  var map = {
    statMods: counts.mods,
    statResources: counts.resources,
    statPlugins: counts.plugins,
    statCosmetics: counts.cosmetics,
  };
  Object.keys(map).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.textContent = fmtNum(map[id] || 0);
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-stat]"), function (el) {
    var key = el.getAttribute("data-stat");
    el.textContent = counts[key] != null ? fmtNum(counts[key]) : "—";
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-stat-downloads]"), function (el) {
    el.textContent = publicStats ? fmtNum(publicStats.totalDownloads || 0) : "—";
  });
}

async function loadPublicStats() {
  if (publicStats) { paintStats(publicStats.counts); return publicStats; }
  try {
    var r = await fetch(API + "/api/stats");
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "Failed");
    publicStats = data;
    paintStats(data.counts || {});
    return data;
  } catch (e) {
    /* leave the placeholders alone rather than show a made-up number */
    return null;
  }
}


/* ============================================================
   Coin transactions — real rows from /api/coins/history
   ============================================================ */
var TX_LABELS = {
  daily_login: "Daily streak",
  daily_reward: "Daily reward",
  weekly_prize: "Weekly leaderboard prize",
  referral: "Referral bonus",
  referred: "Joined with a code",
  ad_reward: "Watched an ad",
  signup: "Welcome bonus",
  purchase: "Purchase",
  admin_gift: "Gift from staff"
};

function txLabel(reason) {
  if (!reason) return "Coins";
  var key = String(reason).split(":")[0];
  if (TX_LABELS[key]) return TX_LABELS[key];
  return key.replace(/_/g, " ").replace(/^./, function (c) { return c.toUpperCase(); });
}

function txIcon(reason) {
  var key = String(reason || "").split(":")[0];
  if (key === "daily_login" || key === "daily_reward") return "fa-gift";
  if (key === "weekly_prize") return "fa-trophy";
  if (key === "referral" || key === "referred") return "fa-user-group";
  if (key === "ad_reward") return "fa-video";
  if (key === "signup") return "fa-seedling";
  if (key.indexOf("cosmetic") === 0 || key === "purchase") return "fa-bag-shopping";
  if (key === "admin_gift") return "fa-hand-holding-heart";
  return "fa-coins";
}

function txWhen(iso) {
  var d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + " · " +
         d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

async function loadTransactions() {
  var list = document.getElementById("txList");
  if (!list) return;
  var token = getToken();
  if (!token) { list.innerHTML = '<div class="tx-empty">Sign in to see your history.</div>'; return; }

  try {
    var r = await fetch(API + "/api/coins/history", { headers: { Authorization: "Bearer " + token } });
    var rows = await r.json();
    if (!r.ok || !Array.isArray(rows)) throw new Error("failed");

    if (!rows.length) {
      list.innerHTML = '<div class="tx-empty">No transactions yet — claim your first reward.</div>';
      return;
    }

    list.innerHTML = rows.slice(0, 20).map(function (t) {
      var amt = Number(t.amount) || 0;
      var out = amt < 0;
      return '<div class="tx-row ' + (out ? "out" : "in") + '">' +
        '<span class="tx-ico"><i class="fas ' + txIcon(t.reason) + '"></i></span>' +
        '<span class="tx-main"><span class="tx-reason">' + txLabel(t.reason) + '</span>' +
        '<span class="tx-when">' + txWhen(t.createdAt) + (t.balanceAfter != null ? " · balance " + fmtNum(t.balanceAfter) : "") + '</span></span>' +
        '<span class="tx-amt">' + (out ? "−" : "+") + fmtNum(Math.abs(amt)) + '</span></div>';
    }).join("");
  } catch (e) {
    list.innerHTML = '<div class="tx-empty">Could not load history — try again in a moment.</div>';
  }
}

document.addEventListener("click", function (e) {
  var btn = e.target.closest && e.target.closest("#txRefresh");
  if (!btn) return;
  loadTransactions();
});


/* One obvious path for a first-time visitor: open the launcher panel and put
   the release button right under their thumb. */
async function downloadLauncher() {
  showSection("fearlauncher");
  var wrap = document.getElementById("fearlauncherContainer");
  if (!wrap) return;
  try { await loadPublicAssets("fearlauncher"); } catch (e) { /* keep going */ }
  await new Promise(function (r) { setTimeout(r, 200); });

  var btn = wrap.querySelector("button");
  if (!btn) {
    var empty = wrap.querySelector(".search-empty");
    if (empty) empty.textContent = "No release published yet — upload one from the admin panel.";
    return;
  }
  btn.scrollIntoView({ behavior: "smooth", block: "center" });
  btn.classList.add("pulse-cta");
  setTimeout(function () { btn.classList.remove("pulse-cta"); }, 2200);
}
window.downloadLauncher = downloadLauncher;


/* ============================================================
   Analytics (admin) — one call, everything on screen
   ============================================================ */
var anDays = 30;
var anData = null;

function anNum(n) { return fmtNum(n || 0); }

function anBars(rows) {
  if (!rows.length) return '<div class="search-empty">No data yet.</div>';
  var max = 1;
  rows.forEach(function (r) { if ((r.value || 0) > max) max = r.value; });
  return rows.map(function (r) {
    var pct = Math.round(((r.value || 0) / max) * 100);
    return '<div class="an-row"><span class="an-name">' + (r.label || r.name || "—") + '</span>' +
      '<span class="an-track"><span style="width:' + pct + '%"></span></span>' +
      '<span class="an-val">' + anNum(r.value) + '</span></div>';
  }).join("");
}

function anList(rows) {
  if (!rows.length) return '<div class="search-empty">No data yet.</div>';
  return rows.map(function (r, i) {
    return '<div class="an-list-row"><span class="an-pos">' + (i + 1) + '</span>' +
      '<span><span class="an-user">' + (r.title || "—") + '</span>' +
      (r.sub ? '<br><span class="an-when">' + r.sub + '</span>' : '') + '</span>' +
      '<span class="an-right">' + (r.right || "") + '</span></div>';
  }).join("");
}

function anRenderChart(series) {
  var box = document.getElementById("anChart");
  if (!box) return;
  if (!series.length) { box.innerHTML = '<div class="search-empty">No daily data in this range.</div>'; return; }
  var max = 1;
  series.forEach(function (d) {
    max = Math.max(max, d.logins || 0, d.online || 0, d.newUsers || 0);
  });
  box.innerHTML = series.map(function (d) {
    var l = Math.round(((d.logins || 0) / max) * 100);
    var o = Math.round(((d.online || 0) / max) * 100);
    var n = Math.round(((d.newUsers || 0) / max) * 100);
    var tip = d.date + " · " + (d.logins || 0) + " logins · " + (d.online || 0) + " online · " + (d.newUsers || 0) + " new";
    return '<div class="an-col" data-tip="' + tip + '">' +
      '<i class="lg-login" style="height:' + l + '%"></i>' +
      '<i class="lg-online" style="height:' + o + '%"></i>' +
      '<i class="lg-new" style="height:' + n + '%"></i></div>';
  }).join("");
}

function anRender(data) {
  var k = data.kpis || {};
  var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };

  set("anUsers", anNum(k.users));
  set("anActive", anNum(k.activeUsers));
  set("anNew", anNum(k.newUsers));
  set("anDownloads", anNum(k.downloads));
  set("anViews", anNum(k.views));
  set("anCoins", anNum(k.coinsCirculating));
  set("anProjects", anNum(k.projects));
  set("anConv", (k.conversionPct || 0) + "%");
  set("anRating", (k.avgRating || 0) + " / 5");
  set("anBanned", anNum(k.bannedUsers));

  var g = data.growth || {};
  var gEl = document.getElementById("anGrowth");
  if (gEl) {
    var up = (g.changePct || 0) >= 0;
    gEl.textContent = (up ? "▲ " : "▼ ") + Math.abs(g.changePct || 0) + "% vs prev";
    gEl.className = "stat-trend " + (up ? "an-badge-up" : "an-badge-down");
  }

  var lbl = document.getElementById("anRangeLabel");
  if (lbl) lbl.innerHTML = '<i class="fas fa-calendar"></i> last ' + anDays + " days";

  anRenderChart(data.series || []);

  var cats = (data.categories || []).map(function (c) {
    return { label: c.category, value: c.downloads };
  });
  var catBox = document.getElementById("anCategories");
  if (catBox) catBox.innerHTML = anBars(cats);

  var eco = data.economy || {};
  var ecoRows = (eco.earned || []).slice(0, 5).map(function (r) {
    return { label: txLabel(r.reason), value: r.total };
  });
  var ecoBox = document.getElementById("anEconomy");
  if (ecoBox) {
    ecoBox.innerHTML = anBars(ecoRows) +
      '<div class="an-mini" style="margin:14px 0 0">' +
      '<div class="an-mini-card"><span>Earned</span><b>' + anNum(eco.earnedTotal) + '</b></div>' +
      '<div class="an-mini-card"><span>Spent</span><b>' + anNum(eco.spentTotal) + '</b></div></div>';
  }

  var tp = document.getElementById("anTopProjects");
  if (tp) {
    var rows = (data.topProjects || []);
    tp.innerHTML = rows.length ? rows.map(function (p, i) {
      return '<tr><td>' + (i + 1) + '</td><td><b>' + p.name + '</b></td><td style="text-transform:capitalize">' + p.category +
        '</td><td>' + anNum(p.downloads) + '</td><td>' + anNum(p.views) + '</td><td>' + p.conversion + '%</td><td>' + (p.rating || 0) + '★</td></tr>';
    }).join("") : '<tr><td colspan="7" style="padding:20px;text-align:center">No projects yet.</td></tr>';
  }

  var players = (data.topPlayers || []).map(function (u) {
    return { title: u.displayName || u.username, sub: "@" + u.username, right: anNum(u.coins) + " coins" };
  });
  var pb = document.getElementById("anTopPlayers");
  if (pb) pb.innerHTML = anList(players);

  var newUsers = (data.recentUsers || []).map(function (u) {
    return { title: u.displayName || u.username, sub: new Date(u.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), right: anNum(u.coins) + " coins" };
  });
  var nb = document.getElementById("anRecentUsers");
  if (nb) nb.innerHTML = anList(newUsers);

  var tx = (data.recentTransactions || []).map(function (t) {
    return { title: t.username, sub: txLabel(t.reason) + " · " + txWhen(t.at), right: (t.amount < 0 ? "−" : "+") + anNum(Math.abs(t.amount)) };
  });
  var tb = document.getElementById("anRecentTx");
  if (tb) tb.innerHTML = anList(tx);
}

async function loadAnalytics() {
  if (!isAdminNow()) return;
  var token = getToken();
  if (!token) return;
  try {
    var r = await fetch(API + "/admin/analytics/full?days=" + anDays, { headers: { Authorization: "Bearer " + token } });
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "failed");
    anData = data;
    anRender(data);
  } catch (e) {
    var box = document.getElementById("anChart");
    if (box) box.innerHTML = '<div class="search-empty">Could not load analytics — check the admin login.</div>';
  }
  /* server health keeps its own endpoint */
  loadAdminStats();
}

document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest(".an-range-btn");
  if (b) {
    document.querySelectorAll(".an-range-btn").forEach(function (x) { x.classList.remove("on"); });
    b.classList.add("on");
    anDays = parseInt(b.getAttribute("data-days"), 10) || 30;
    loadAnalytics();
    return;
  }
  var r2 = e.target.closest && e.target.closest("#anRefresh");
  if (r2) loadAnalytics();
});

/* ============================================================
   Trending — the ranking algorithm on the dashboard
   ============================================================ */
async function loadTrending() {
  var box = document.getElementById("trendingGrid");
  if (!box) return;
  try {
    var r = await fetch(API + "/api/trending?limit=6");
    var data = await r.json();
    if (!r.ok) throw new Error("failed");
    var items = data.items || [];
    if (!items.length) { box.innerHTML = '<div class="search-empty">No project published yet.</div>'; return; }
    box.innerHTML = items.map(function (a) {
      var pid = a._id || a.id || "";
      return '<div class="shop-item" data-project="' + pid + '" role="button" tabindex="0">' +
        assetArt(a, (a.category === "plugins" ? "fa-plug" : a.category === "resources" ? "fa-box" : a.category === "shaders" ? "fa-sun" : a.category === "launcher" ? "fa-rocket" : "fa-cube")) +
        '<h4 style="font-family:\'Outfit\',sans-serif;font-size:15px;font-weight:800;margin:0 0 4px">' + a.name + '</h4>' +
        '<div style="font-size:11.5px;color:var(--ink-3);font-weight:800;margin-bottom:8px;text-transform:capitalize">' + a.category + ' · ' + a.version + '</div>' +
        '<p style="font-size:12.5px;color:var(--ink-2);margin:0 0 10px">' + mdPreview(a.description, 90) + '</p>' +
        '<div class="shop-item-price"><i class="fas fa-download"></i> ' + fmtNum(a.downloads) + '</div>' +
        '<button class="full-width" onclick="purchaseAndDownloadAsset(\'' + pid + '\')"><i class="fas fa-download"></i> ' +
        (a.coinCost > 0 ? "Buy · " + fmtNum(a.coinCost) : "Free download") + '</button></div>';
    }).join("");
  } catch (e) {
    box.innerHTML = '<div class="search-empty">Could not load the ranking.</div>';
  }
}


/* ============================================================
   Avatar — the player's own skin head, then logo, then initial
   ============================================================ */
function renderAvatar(userInfo) {
  var av = document.getElementById("userAvatar");
  if (!av) return;

  var info = userInfo || {};
  var letter = String(info.username || "U").charAt(0).toUpperCase();
  av.textContent = "";
  av.style.backgroundImage = "";
  av.innerHTML = "";

  function fallbackToLogoOrLetter() {
    av.innerHTML = "";
    av.style.backgroundImage = "";
    if (info.hasLogo && info.uuid) {
      av.style.backgroundImage = "url(/logos/" + info.uuid + ".png?t=" + Date.now() + ")";
      av.style.backgroundSize = "cover";
      av.style.backgroundPosition = "center";
      return;
    }
    var s = document.createElement("img");
    s.alt = "";
    s.src = STEVE_HEAD;
    s.onerror = function () { s.remove(); av.textContent = letter; };
    av.appendChild(s);
  }

  if (!info.uuid) { fallbackToLogoOrLetter(); return; }

  /* /skins/<uuid>_head.png renders the 8x8 face + hat layer from the skin
     the player uploaded, so the header shows their character. */
  var img = document.createElement("img");
  img.alt = "";
  img.decoding = "async";
  img.src = "/skins/" + info.uuid + "_head.png?t=" + Date.now();
  img.onerror = function () { img.onerror = null; fallbackToLogoOrLetter(); };
  av.appendChild(img);
}


/* ============================================================
   PROFILE STUDIO — load, live preview, save
   ============================================================ */
var custState = { accent: "violet", banner: "bloom", data: null };

function custVal(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }
function custSet(id, v) { var el = document.getElementById(id); if (el) el.value = v == null ? "" : v; }

function custLinkUrl(kind, raw) {
  var v = String(raw || "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (kind === "youtube") return "https://youtube.com/@" + v.replace(/^@/, "");
  if (kind === "twitch") return "https://twitch.tv/" + v;
  if (kind === "x") return "https://x.com/" + v.replace(/^@/, "");
  if (kind === "github") return "https://github.com/" + v;
  if (kind === "discord") return "https://discord.com/users/" + v;
  return "https://" + v;
}

function custLinkIcon(kind) {
  return { youtube: "fa-brands fa-youtube", discord: "fa-brands fa-discord", twitch: "fa-brands fa-twitch",
           x: "fa-brands fa-x-twitter", github: "fa-brands fa-github", website: "fas fa-globe" }[kind] || "fas fa-link";
}

function custRenderPreview() {
  var name = custVal("profileDisplayName") || (custState.data && custState.data.username) || "Your name";
  var status = custVal("custStatus");
  var bio = custVal("profileBio");
  var region = custVal("custRegion");
  var mode = custVal("custMode");

  var nEl = document.getElementById("custName");
  if (nEl) nEl.textContent = name;
  var sEl = document.getElementById("custStatusPreview");
  if (sEl) sEl.textContent = status || "No status yet";
  var bEl = document.getElementById("custBioPreview");
  if (bEl) bEl.textContent = bio || "Your bio will appear here.";

  var meta = [];
  if (region) meta.push(region);
  if (mode) meta.push(mode);
  if (custState.data && custState.data.createdAt) {
    meta.push("joined " + new Date(custState.data.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" }));
  }
  var mEl = document.getElementById("custMeta");
  if (mEl) mEl.innerHTML = meta.map(function (m) { return "<span>" + m + "</span>"; }).join("");

  var kinds = ["youtube", "discord", "twitch", "x", "github", "website"];
  var ids = { youtube: "linkYoutube", discord: "linkDiscord", twitch: "linkTwitch", x: "linkX", github: "linkGithub", website: "linkWebsite" };
  var links = kinds.map(function (k) {
    var v = custVal(ids[k]);
    if (!v) return "";
    return '<a href="' + custLinkUrl(k, v) + '" target="_blank" rel="noopener noreferrer"><i class="' + custLinkIcon(k) + '"></i>' + k + "</a>";
  }).join("");
  var lEl = document.getElementById("custLinksPreview");
  if (lEl) lEl.innerHTML = links || '<span style="font-size:11.5px;color:var(--ink-3)">No links added yet.</span>';

  var head = document.getElementById("custHead");
  if (head) {
    var letter = (name || "U").charAt(0).toUpperCase();
    var uuid = custState.data && custState.data.uuid;
    if (uuid && custState.data.hasSkin !== false) {
      /* build the <img> by hand: setting textContent afterwards would wipe it */
      var img = document.createElement("img");
      img.alt = "";
      img.src = "/skins/" + uuid + "_head.png?t=" + Date.now();
      img.onerror = function () {
        if (img.parentNode) img.parentNode.removeChild(img);
        head.textContent = letter;
      };
      head.textContent = "";
      head.appendChild(img);
    } else {
      head.textContent = letter;
    }
  }

  var preview = document.getElementById("custPreview");
  if (preview) preview.className = "pcard accent-" + custState.accent;

  var banner = document.getElementById("custBanner");
  if (banner) banner.className = "pcard-banner bn-" + custState.banner;
}

async function loadCustomization() {
  var token = getToken();
  if (!token) return;
  try {
    var r = await fetch(API + "/api/profile", { headers: { Authorization: "Bearer " + token } });
    var data = await r.json();
    if (!r.ok) return;
    var p = data.profile || {};
    custState.data = p;
    custState.accent = p.accent || "violet";
    custState.banner = p.banner || "bloom";

    custSet("profileDisplayName", p.displayName || "");
    custSet("profileBio", p.bio || "");
    custSet("profileDescription", p.description || "");
    custSet("custStatus", p.status || "");
    custSet("custRegion", p.region || "");
    custSet("custMode", p.favouriteMode || "");
    var links = p.links || {};
    custSet("linkYoutube", links.youtube || "");
    custSet("linkDiscord", links.discord || "");
    custSet("linkTwitch", links.twitch || "");
    custSet("linkX", links.x || "");
    custSet("linkGithub", links.github || "");
    custSet("linkWebsite", links.website || "");

    var uname = document.getElementById("profileUsernameReadonly");
    if (uname) uname.textContent = "@" + (p.username || "username");
    var views = document.getElementById("custViews");
    if (views) views.textContent = fmtNum(p.profileViews || 0);

    var lp = document.getElementById("logoPreview");
    if (lp && p.logoUrl) lp.src = p.logoUrl + "?t=" + Date.now();

    Array.prototype.forEach.call(document.querySelectorAll("#custAccents .swatch"), function (b) {
      b.classList.toggle("on", b.getAttribute("data-accent") === custState.accent);
    });
    Array.prototype.forEach.call(document.querySelectorAll("#custBanners .banner-swatch"), function (b) {
      b.classList.toggle("on", b.getAttribute("data-banner") === custState.banner);
    });

    studioExtraFill(p);
    custRenderPreview();
  } catch (e) { /* keep the form usable */ }
}

async function saveCustomization() {
  var token = getToken();
  var msg = document.getElementById("profileMsg");
  if (!token) return;
  var body = {
    displayName: custVal("profileDisplayName"),
    bio: custVal("profileBio"),
    description: custVal("profileDescription"),
    status: custVal("custStatus"),
    region: custVal("custRegion"),
    favouriteMode: custVal("custMode"),
    accent: custState.accent,
    banner: custState.banner,
    pronouns: (document.getElementById("custPronouns") || {}).value || "",
    timezone: (document.getElementById("custTimezone") || {}).value || "",
    favouriteBlock: (document.getElementById("custBlock") || {}).value || "",
    favouriteMob: (document.getElementById("custMob") || {}).value || "",
    discordTag: (document.getElementById("custDiscordTag") || {}).value || "",
    languages: String((document.getElementById("custLanguages") || {}).value || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean),
    lookingFor: Array.prototype.slice.call(document.querySelectorAll("[data-look].on")).map(function (b) { return b.getAttribute("data-look"); }),
    avatarFrame: (document.querySelector("[data-frame].on") || {}).getAttribute ? document.querySelector("[data-frame].on").getAttribute("data-frame") : "none",
    cardTheme: (document.querySelector("[data-theme].on") || {}).getAttribute ? document.querySelector("[data-theme].on").getAttribute("data-theme") : "bloom",
    layout: (document.getElementById("custLayout") || {}).value || "hero",
    privacy: {
      followers: !!(document.getElementById("privFollowers") || {}).checked,
      coins: !!(document.getElementById("privCoins") || {}).checked,
      joined: !!(document.getElementById("privJoined") || {}).checked,
      activity: !!(document.getElementById("privActivity") || {}).checked,
    },
    featuredProject: {
      name: custVal("featName"),
      category: custVal("featCat"),
      link: custVal("featLink"),
    },
    notifyPrefs: {
      messages: !!(document.getElementById("prefMessages") || {}).checked,
      follows: !!(document.getElementById("prefFollows") || {}).checked,
      coins: !!(document.getElementById("prefCoins") || {}).checked,
      badges: !!(document.getElementById("prefBadges") || {}).checked,
    },
    links: {
      youtube: custVal("linkYoutube"),
      discord: custVal("linkDiscord"),
      twitch: custVal("linkTwitch"),
      x: custVal("linkX"),
      github: custVal("linkGithub"),
      website: custVal("linkWebsite"),
    },
  };
  try {
    var r = await fetch(API + "/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(body),
    });
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "Save failed");
    if (msg) { msg.className = "msg success"; msg.textContent = "Profile saved."; }
    roleToast("Profile saved");
    var info = currentUserInfo();
    info.displayName = body.displayName;
    localStorage.setItem("userInfo", JSON.stringify(info));
    loadCustomization();
  } catch (e) {
    if (msg) { msg.className = "msg error"; msg.textContent = e.message || "Could not save."; }
  }
}

/* ============================================================
   PLAYER LOOKUP — public profile with a 3D character
   ============================================================ */
var plViewer = null;

function plLinkChip(kind, raw) {
  var url = custLinkUrl(kind, raw);
  if (!url) return "";
  return '<a class="sx-chip" style="color:var(--violet-deep);background:#fff;border-color:var(--line-strong)" href="' + url + '" target="_blank" rel="noopener noreferrer"><i class="' + custLinkIcon(kind) + '"></i>' + kind + "</a>";
}

async function lookupPlayer(name) {
  var box = document.getElementById("plResult");
  if (!box) return;
  var uname = String(name || custVal("plInput")).trim().replace(/^@/, "");
  if (!uname) { box.innerHTML = '<div class="search-empty">Type a username first.</div>'; return; }
  box.innerHTML = '<div class="search-empty">Looking up ' + uname + "...</div>";

  try {
    var r = await fetch(API + "/api/profile/" + encodeURIComponent(uname));
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "Player not found");

    var p = data.profile || {};
    var links = p.links || {};
    var chips = ["youtube", "discord", "twitch", "x", "github", "website"]
      .map(function (k) { return plLinkChip(k, links[k]); }).join("");

    box.innerHTML =
      '<div class="pl-card">' +
        '<div class="pl-viewer" id="plViewerWrap"><canvas id="plCanvas"></canvas></div>' +
        '<div class="pl-info">' +
          '<h2>' + (p.displayName || p.username) + '</h2>' +
          '<div class="pl-user">@' + p.username + (p.role && p.role !== "user" ? " · " + p.role : "") + '</div>' +
          (p.status ? '<div class="pl-status">' + p.status + '</div>' : '') +
          (p.bio ? '<p class="pl-bio">' + p.bio + '</p>' : '') +
          (p.description ? '<p class="pl-desc">' + p.description + '</p>' : '') +
          '<div class="pl-stats">' +
            '<span><i class="fas fa-eye"></i> ' + fmtNum(p.profileViews || 0) + ' views</span>' +
            '<span><i class="fas fa-calendar"></i> joined ' + new Date(p.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) + '</span>' +
            (p.hasSkin ? '<span><i class="fas fa-shirt"></i> custom skin</span>' : '') +
            (p.hasCape ? '<span><i class="fas fa-flag"></i> cape</span>' : '') +
            (p.premium ? '<span><i class="fas fa-star"></i> premium</span>' : '') +
            (p.region ? '<span><i class="fas fa-location-dot"></i> ' + p.region + '</span>' : '') +
            (p.favouriteMode ? '<span><i class="fas fa-gamepad"></i> ' + p.favouriteMode + '</span>' : '') +
          '</div>' +
          '<div class="pl-links">' + (chips || '<span style="font-size:12px;color:var(--ink-3)">No links shared.</span>') + '</div>' +
        '</div>' +
      '</div>';

    /* 3D character with their own skin, if the library is on the page */
    if (window.skinview3d && p.skinUrl) {
      try {
        var canvas = document.getElementById("plCanvas");
        if (plViewer && plViewer.dispose) plViewer.dispose();
        plViewer = new skinview3d.SkinViewer({
          canvas: canvas,
          width: 240,
          height: 288,
          skin: p.skinUrl + "?t=" + Date.now(),
          model: p.skinModel === "slim" ? "slim" : "classic",
        });
        plViewer.autoRotate = true;
        plViewer.autoRotateSpeed = 0.6;
      } catch (e) { /* the card still shows without the 3D view */ }
    }
  } catch (e) {
    box.innerHTML = '<div class="search-empty">' + (e.message || "Player not found") + '</div>';
  }
}


document.addEventListener("click", function (e) {
  var sw = e.target.closest && e.target.closest("#custAccents .swatch");
  if (sw) {
    custState.accent = sw.getAttribute("data-accent");
    document.querySelectorAll("#custAccents .swatch").forEach(function (b) { b.classList.remove("on"); });
    sw.classList.add("on");
    custRenderPreview();
    return;
  }
  var bn = e.target.closest && e.target.closest("#custBanners .banner-swatch");
  if (bn) {
    custState.banner = bn.getAttribute("data-banner");
    document.querySelectorAll("#custBanners .banner-swatch").forEach(function (b) { b.classList.remove("on"); });
    bn.classList.add("on");
    custRenderPreview();
    return;
  }
  if (e.target.closest && e.target.closest("#saveProfileBtn")) { saveCustomization(); return; }
  if (e.target.closest && e.target.closest("#plSearchBtn")) { lookupPlayer(); return; }
});

document.addEventListener("input", function (e) {
  var id = e.target && e.target.id;
  if (["profileDisplayName", "profileBio", "custStatus", "custRegion", "custMode",
       "linkYoutube", "linkDiscord", "linkTwitch", "linkX", "linkGithub", "linkWebsite"].indexOf(id) !== -1) {
    custRenderPreview();
  }
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && e.target && e.target.id === "plInput") { lookupPlayer(); }
});


/* ============================================================
   PLAYER DIRECTORY — every player, paged
   ============================================================ */
var plPage = 1;
var plSort = "new";
var plTotalPages = 1;

var STEVE_HEAD = "/img/steve-head.png";

/* Every player gets a head: their own skin if they uploaded one, otherwise
   the classic Steve face. The initial is only a last-resort fallback. */
function headUrlFor(p) {
  if (!p) return STEVE_HEAD;
  /* the API may hand us headUrl, a uuid, or only a skinUrl — accept all three */
  if (p.headUrl) return p.headUrl;
  if (p.hasSkin && p.uuid) return "/skins/" + p.uuid + "_head.png";
  if (p.hasSkin && p.skinUrl) return String(p.skinUrl).replace(/\.png(\?.*)?$/i, "_head.png");
  if (p.uuid && (p.hasSkin === undefined) && p.skinUrl) {
    return String(p.skinUrl).replace(/\.png(\?.*)?$/i, "_head.png");
  }
  return STEVE_HEAD;
}

function plFaceHtml(p, size) {
  var letter = String(p.displayName || p.username || "?").charAt(0).toUpperCase().replace(/[^A-Z0-9]/g, "") || "?";
  var src = headUrlFor(p);
  return '<img alt="" src="' + src + '" onerror="this.onerror=null;this.src=\'' + STEVE_HEAD + '\';this.dataset.letter=\'' + letter + '\'">';
}

async function loadPlayers(page, sort) {
  var grid = document.getElementById("plGrid");
  var pager = document.getElementById("plPager");
  var count = document.getElementById("plCount");
  if (!grid) return;

  plPage = Math.max(1, page || 1);
  plSort = sort || plSort;
  grid.innerHTML = '<div class="search-empty">Loading players...</div>';

  try {
    var r = await fetch(API + "/api/players?page=" + plPage + "&limit=24&sort=" + encodeURIComponent(plSort));
    var data = await r.json();
    if (!r.ok) throw new Error("failed");

    var players = data.players || [];
    plTotalPages = data.pages || 1;

    if (count) count.innerHTML = '<i class="fas fa-users"></i> ' + fmtNum(data.total || 0) + " players";

    if (!players.length) {
      grid.innerHTML = '<div class="search-empty">No players found.</div>';
      if (pager) pager.innerHTML = "";
      return;
    }

    grid.innerHTML = players.map(function (p) {
      return '<button class="pl-tile" data-player="' + p.username + '">' +
        '<span class="pl-tile-face">' + plFaceHtml(p) + '</span>' +
        '<span class="pl-tile-meta"><b>' + (p.displayName || p.username) + '</b>' +
        '<span>@' + p.username + '</span></span>' +
        (p.role && p.role !== "user" ? '<span class="pl-badge">' + p.role + '</span>' : '') +
        '</button>';
    }).join("");

    if (pager) {
      var buttons = [];
      buttons.push('<button data-page="' + Math.max(1, plPage - 1) + '"' + (plPage <= 1 ? " disabled" : "") + '><i class="fas fa-chevron-left"></i></button>');
      var start = Math.max(1, plPage - 2), end = Math.min(plTotalPages, start + 4);
      start = Math.max(1, end - 4);
      for (var i = start; i <= end; i++) {
        buttons.push('<button data-page="' + i + '" class="' + (i === plPage ? "on" : "") + '">' + i + '</button>');
      }
      buttons.push('<button data-page="' + Math.min(plTotalPages, plPage + 1) + '"' + (plPage >= plTotalPages ? " disabled" : "") + '><i class="fas fa-chevron-right"></i></button>');
      buttons.push('<span class="pl-page-info">page ' + plPage + " / " + plTotalPages + '</span>');
      pager.innerHTML = buttons.join("");
    }
  } catch (e) {
    grid.innerHTML = '<div class="search-empty">Could not load players.</div>';
  }
}

/* ---------- suggestions while typing ---------- */
var plSuggestTimer = null;

function plSuggest(query) {
  var box = document.getElementById("plSuggest");
  if (!box) return;
  var q = String(query || "").trim();
  if (q.length < 1) { box.classList.remove("show"); box.innerHTML = ""; return; }

  clearTimeout(plSuggestTimer);
  plSuggestTimer = setTimeout(async function () {
    try {
      var r = await fetch(API + "/api/player/search?q=" + encodeURIComponent(q));
      var data = await r.json();
      var rows = (data.players || data.results || []).slice(0, 6);
      if (!rows.length) { box.classList.remove("show"); return; }
      box.innerHTML = rows.map(function (p) {
        var name = p.username || p;
        return '<button data-player="' + name + '">' +
          '<img alt="" src="' + headUrlFor(p) + '">' +
          '<span>' + (p.displayName || name) + '</span><small>@' + name + '</small></button>';
      }).join("");
      box.classList.add("show");
    } catch (e) { box.classList.remove("show"); }
  }, 180);
}

/* ============================================================
   PLAYER DASHBOARD — big 3D character, emote, follow, chat
   ============================================================ */
var pdmViewer = null;
var pdmUser = null;

function pdmEmote(kind) {
  if (!pdmViewer) return;
  try {
    if (kind === "wave" && window.skinview3d && skinview3d.WaveAnimation) {
      pdmViewer.animation = new skinview3d.WaveAnimation();
      pdmViewer.autoRotate = false;
    } else if (kind === "idle" && window.skinview3d && skinview3d.IdleAnimation) {
      pdmViewer.animation = new skinview3d.IdleAnimation();
      pdmViewer.autoRotate = true;
      pdmViewer.autoRotateSpeed = 0.4;
    } else {
      pdmViewer.animation = null;
      pdmViewer.autoRotate = true;
      pdmViewer.autoRotateSpeed = kind === "spin" ? 2.4 : 0.8;
    }
  } catch (e) { /* older skinview3d builds just keep rotating */ }

  document.querySelectorAll(".pdm-emote[data-emote]").forEach(function (b) {
    b.classList.toggle("on", b.getAttribute("data-emote") === kind);
  });
}

async function openPlayerDashboard(username) {
  var overlay = document.getElementById("pdmOverlay");
  if (!overlay) return;
  pdmUser = username;
  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("nav-open");

  var nameEl = document.getElementById("pdmName");
  if (nameEl) nameEl.textContent = username;
  var chatBox = document.getElementById("pdmChat");
  if (chatBox) chatBox.hidden = true;

  try {
    var r = await fetch(API + "/api/profile/" + encodeURIComponent(username));
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "Player not found");
    var p = data.profile || {};

    document.getElementById("pdmName").textContent = p.displayName || p.username;
    document.getElementById("pdmUser").textContent = "@" + p.username + (p.role && p.role !== "user" ? " · " + p.role : "");
    document.getElementById("pdmStatus").textContent = p.status || "";
    document.getElementById("pdmBio").textContent = p.bio || "";
    document.getElementById("pdmDesc").textContent = p.description || "";

    var face = document.getElementById("pdmFace");
    face.innerHTML = "";
    var fimg = document.createElement("img");
    fimg.alt = "";
    fimg.src = headUrlFor(p);
    fimg.onerror = function () { fimg.onerror = null; fimg.src = STEVE_HEAD; };
    face.appendChild(fimg);

    var stats = [
      ["fa-eye", fmtNum(p.profileViews || 0) + " views"],
      ["fa-calendar", "joined " + new Date(p.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })],
    ];
    if (p.hasSkin) stats.push(["fa-shirt", "custom skin"]);
    if (p.hasCape) stats.push(["fa-flag", "cape"]);
    if (p.premium) stats.push(["fa-star", "premium"]);
    if (p.region) stats.push(["fa-location-dot", p.region]);
    if (p.favouriteMode) stats.push(["fa-gamepad", p.favouriteMode]);
    document.getElementById("pdmStats").innerHTML = stats.map(function (x) {
      return '<span><i class="fas ' + x[0] + '"></i> ' + x[1] + "</span>";
    }).join("");

    /* card theme + avatar frame + the extra profile details */
    var card = document.querySelector(".pdm");
    if (card) {
      card.setAttribute("data-theme", p.cardTheme || "bloom");
      card.setAttribute("data-layout", p.layout === "compact" ? "compact" : "hero");
    }
    var faceBox = document.getElementById("pdmFace");
    if (faceBox) faceBox.setAttribute("data-frame", p.avatarFrame || "none");

    var extra = [];
    if (p.pronouns) extra.push('<span class="pdm-tag"><i class="fas fa-quote-left"></i>' + p.pronouns + "</span>");
    if (p.timezone) extra.push('<span class="pdm-tag"><i class="fas fa-clock"></i>' + p.timezone + "</span>");
    if (p.favouriteBlock) extra.push('<span class="pdm-tag"><i class="fas fa-cube"></i>' + p.favouriteBlock + "</span>");
    if (p.favouriteMob) extra.push('<span class="pdm-tag"><i class="fas fa-paw"></i>' + p.favouriteMob + "</span>");
    (p.languages || []).forEach(function (l) { extra.push('<span class="pdm-tag"><i class="fas fa-language"></i>' + l + "</span>"); });
    (p.lookingFor || []).forEach(function (l) { extra.push('<span class="pdm-tag pdm-tag--look"><i class="fas fa-crosshairs"></i>' + l + "</span>"); });
    if (p.discordTag) extra.push('<span class="pdm-tag"><i class="fab fa-discord"></i>' + p.discordTag + "</span>");

    var extraBox = document.getElementById("pdmExtra");
    if (extraBox) { extraBox.innerHTML = extra.join(""); extraBox.hidden = extra.length === 0; }

    /* privacy: hide what the player asked to keep private */
    var priv = p.privacy || {};
    if (priv.coins === false) {
      var coinStat = document.querySelector("#pdmStats [data-stat='coins']");
      if (coinStat) coinStat.hidden = true;
    }

    var badges = p.badges || [];
    var bEl = document.getElementById("pdmBadges");
    if (bEl) {
      bEl.innerHTML = badges.map(function (b) {
        return '<span><i class="fas ' + (b.icon || "fa-award") + '"></i> ' + b.label + "</span>";
      }).join("");
    }

    var fp = p.featuredProject || {};
    var fEl = document.getElementById("pdmFeatured");
    if (fEl) {
      if (fp.name) {
        fEl.hidden = false;
        fEl.innerHTML = '<b><i class="fas fa-thumbtack"></i> ' + fp.name + '</b>' +
          (fp.category ? fp.category + " · " : "") +
          (fp.link ? '<a href="' + fp.link + '" target="_blank" rel="noopener noreferrer">open</a>' : "");
      } else {
        fEl.hidden = true;
      }
    }

    var links = p.links || {};
    var chips = ["youtube", "discord", "twitch", "x", "github", "website"]
      .map(function (k) { return plLinkChip(k, links[k]); }).join("");
    document.getElementById("pdmLinks").innerHTML = chips;

    var cape = document.getElementById("pdmCape");
    window.__pdmCapeUrl = (p.hasCape && p.uuid) ? "/skins/" + p.uuid + "_cape.png?t=" + Date.now() : null;
    if (p.hasCape && cape) { cape.hidden = false; cape.querySelector("img").src = window.__pdmCapeUrl; }
    else if (cape) cape.hidden = true;

    loadPresence(p.username);
    loadSocial(p.username);

    var capeBtn = document.getElementById("pdmCapeToggle");
    if (capeBtn) {
      capeBtn.style.display = p.hasCape ? "" : "none";
      capeBtn.classList.toggle("on", !!p.hasCape);
      capeBtn.title = p.hasCape ? "Hide cape" : "No cape";
    }

    /* 3D character with an emote on open */
    if (window.skinview3d) {
      try {
        var canvas = document.getElementById("pdmCanvas");
        if (pdmViewer && pdmViewer.dispose) pdmViewer.dispose();
        var viewerOpts = {
          canvas: canvas, width: 320, height: 400,
          model: p.skinModel === "slim" ? "slim" : "classic",
        };
        /* with no skin uploaded, skinview3d falls back to its own Steve */
        if (p.hasSkin && p.uuid) viewerOpts.skin = "/skins/" + p.uuid + ".png?t=" + Date.now();
        else if (p.hasSkin && p.skinUrl) viewerOpts.skin = p.skinUrl + "?t=" + Date.now();
        /* the cape rides on the same model */
        if (p.hasCape && p.uuid) viewerOpts.cape = "/skins/" + p.uuid + "_cape.png?t=" + Date.now();
        pdmViewer = new skinview3d.SkinViewer(viewerOpts);

        /* older builds ignore the option, so load it explicitly too.
           loadCape returns a promise — a bad cape size must not become an
           unhandled rejection, we just drop the cape. */
        if (p.hasCape && p.uuid && pdmViewer.loadCape) {
          try {
            var cp = pdmViewer.loadCape("/skins/" + p.uuid + "_cape.png?t=" + Date.now());
            if (cp && typeof cp.catch === "function") {
              cp.catch(function () {
                var b = document.getElementById("pdmCapeToggle");
                if (b) { b.classList.remove("on"); b.title = "Cape could not be loaded"; }
              });
            }
          } catch (e) {}
        }
        pdmEmote("wave");
        setTimeout(function () { if (pdmViewer) { pdmViewer.animation = null; pdmViewer.autoRotate = true; pdmViewer.autoRotateSpeed = 0.7; } }, 2600);
      } catch (e) { /* still shows the card */ }
    }

    /* follow state */
    var followBtn = document.getElementById("pdmFollow");
    var followersEl = document.getElementById("pdmFollowers");
    try {
      var fr = await fetch(API + "/api/follow/" + encodeURIComponent(username));
      var fd = await fr.json();
      if (fr.ok) {
        var following = !!(fd.following || fd.isFollowing);
        followBtn.classList.toggle("on", following);
        followBtn.innerHTML = following ? '<i class="fas fa-check"></i> Following' : '<i class="fas fa-user-plus"></i> Follow';
        if (followersEl) followersEl.textContent = fmtNum(fd.followers || fd.followerCount || 0) + " followers";
      }
    } catch (e) { /* follow button still works on click */ }
  } catch (e) {
    document.getElementById("pdmName").textContent = "Not found";
    document.getElementById("pdmBio").textContent = e.message || "Player not found.";
  }
}

function closePlayerDashboard() {
  var overlay = document.getElementById("pdmOverlay");
  if (!overlay) return;
  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("nav-open");
  if (pdmViewer && pdmViewer.dispose) { try { pdmViewer.dispose(); } catch (e) {} pdmViewer = null; }
}

/* ---------- chat ---------- */
async function loadChat(username) {
  var body = document.getElementById("pdmChatBody");
  var note = document.getElementById("pdmChatNote");
  if (!body) return;
  var token = getToken();
  if (!token) { body.innerHTML = '<div class="search-empty">Sign in to use chat.</div>'; return; }
  body.innerHTML = '<div class="search-empty">Loading...</div>';

  try {
    var r = await fetch(API + "/api/chat/" + encodeURIComponent(username), { headers: { Authorization: "Bearer " + token } });
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "failed");
    var msgs = data.messages || [];

    if (note) note.textContent = "Messages are removed " + (data.keepDays || 7) + " days after the last reply.";
    body.innerHTML = msgs.length ? msgs.map(function (m) {
      var tick = m.mine ? '<span class="tick' + (m.seen ? " seen" : "") + '">' + (m.seen ? "Seen" : "Sent") + "</span>" : "";
      return '<div class="pdm-msg' + (m.mine ? " mine" : "") + '">' + m.text + tick +
        '<time>' + new Date(m.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + '</time></div>';
    }).join("") : '<div class="search-empty">No messages yet. Send the first one.</div>';
    body.scrollTop = body.scrollHeight;
  } catch (e) {
    body.innerHTML = '<div class="search-empty">Could not load the chat.</div>';
  }
}

async function sendChat() {
  var input = document.getElementById("pdmChatText");
  var msg = document.getElementById("pdmChatMsg");
  var token = getToken();
  if (!input || !token) return;
  var text = input.value.trim();
  if (!text) return;
  input.value = "";
  try {
    var r = await fetch(API + "/api/chat/" + encodeURIComponent(pdmUser), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ text: text }),
    });
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "failed");
    if (msg) { msg.className = "msg success"; msg.textContent = "Sent. This chat is kept for 7 days."; }
    loadChat(pdmUser);
  } catch (e) {
    if (msg) { msg.className = "msg error"; msg.textContent = e.message || "Message could not be sent."; }
  }
}

/* ---------- wiring ---------- */
document.addEventListener("click", function (e) {
  var tile = e.target.closest && e.target.closest("[data-player]");
  if (tile) {
    var name = tile.getAttribute("data-player");
    var sug = document.getElementById("plSuggest");
    if (sug) { sug.classList.remove("show"); sug.innerHTML = ""; }
    openPlayerDashboard(name);
    return;
  }

  var pageBtn = e.target.closest && e.target.closest("#plPager button[data-page]");
  if (pageBtn && !pageBtn.disabled) { loadPlayers(parseInt(pageBtn.getAttribute("data-page"), 10), plSort); return; }

  var sortBtn = e.target.closest && e.target.closest("#plSort .an-range-btn");
  if (sortBtn) {
    document.querySelectorAll("#plSort .an-range-btn").forEach(function (b) { b.classList.remove("on"); });
    sortBtn.classList.add("on");
    loadPlayers(1, sortBtn.getAttribute("data-sort"));
    return;
  }

  if (e.target.closest && e.target.closest("#pdmClose")) { closePlayerDashboard(); return; }
  if (e.target.closest && e.target.closest("#pdmChatToggle")) {
    closePlayerDashboard();
    openDm(pdmUser);
    return;
  }
  if (e.target.closest && e.target.closest("#pdmChatSend")) { sendChat(); return; }

  var emote = e.target.closest && e.target.closest(".pdm-emote");
  if (emote) { pdmEmote(emote.getAttribute("data-emote")); return; }

  var capeBtn = e.target.closest && e.target.closest("#pdmCapeToggle");
  if (capeBtn) {
    if (!pdmViewer) return;
    var showing = capeBtn.classList.contains("on");
    try {
      /* loadCape(null) removes the cape on every skinview3d build, and passing
         the url again puts it back — safer than poking at internals */
      if (showing) {
        var off = pdmViewer.loadCape(null);
        if (off && typeof off.catch === "function") off.catch(function () {});
        if (pdmViewer.cape) pdmViewer.cape.visible = false;
      } else if (window.__pdmCapeUrl && pdmViewer.loadCape) {
        var pr = pdmViewer.loadCape(window.__pdmCapeUrl);
        if (pr && typeof pr.catch === "function") pr.catch(function () {});
      }
    } catch (err) { /* keep the model usable */ }
    capeBtn.classList.toggle("on", !showing);
    capeBtn.title = showing ? "Show cape" : "Hide cape";
    return;
  }

  var follow = e.target.closest && e.target.closest("#pdmFollow");
  if (follow) {
    var token = getToken();
    if (!token) { roleToast("Sign in to follow players."); return; }
    var isOn = follow.classList.contains("on");
    fetch(API + "/api/follow/" + encodeURIComponent(pdmUser), {
      method: isOn ? "DELETE" : "POST",
      headers: { Authorization: "Bearer " + token },
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.d.error || "failed");
        follow.classList.toggle("on", !isOn);
        follow.innerHTML = !isOn ? '<i class="fas fa-check"></i> Following' : '<i class="fas fa-user-plus"></i> Follow';
        roleToast(!isOn ? "Followed " + pdmUser : "Unfollowed " + pdmUser);
      })
      .catch(function (err) { roleToast(err.message || "Could not follow this player."); });
    return;
  }
});

document.addEventListener("input", function (e) {
  if (e.target && e.target.id === "plInput") plSuggest(e.target.value);
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closePlayerDashboard();
  if (e.key === "Enter" && e.target && e.target.id === "plInput") {
    var v = e.target.value.trim();
    if (v) openPlayerDashboard(v);
  }
  if (e.key === "Enter" && e.target && e.target.id === "pdmChatText") sendChat();
});


/* ============================================================
   Markdown -> clean HTML (no external library)
   Handles: headings, bold/italic, inline code, links, lists,
   tables, blockquotes, rules and paragraphs. Everything is
   escaped first, so a description can never inject markup.
   ============================================================ */
function mdEscape(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function mdRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) { return c.trim(); });
}

function renderMarkdown(src) {
  if (!src) return "";
  var text = mdEscape(String(src).replace(/\r\n/g, "\n"));

  /* protect inline code */
  var codes = [];
  text = text.replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return "\u0001" + (codes.length - 1) + "\u0001"; });

  /* links, then bare urls */
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  text = text.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,
    '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');

  /* bold + italic */
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");

  var lines = text.split("\n");
  var out = [];
  var i = 0;

  while (i < lines.length) {
    var line = lines[i];

    /* table: header row followed by a separator row */
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
      var head = mdRow(line);
      i += 2;
      var body = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) { body.push(mdRow(lines[i])); i++; }
      out.push('<div class="md-tablewrap"><table class="md-table"><thead><tr>' +
        head.map(function (h) { return "<th>" + h + "</th>"; }).join("") +
        "</tr></thead><tbody>" +
        body.map(function (r) {
          return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>";
        }).join("") +
        "</tbody></table></div>");
      continue;
    }

    /* headings */
    var h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      var lvl = Math.min(4, h[1].length + 1);
      out.push("<h" + lvl + ' class="md-h">' + h[2] + "</h" + lvl + ">");
      i++;
      continue;
    }

    /* horizontal rule */
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push('<hr class="md-hr">'); i++; continue; }

    /* blockquote — ">" arrives as "&gt;" because the text is escaped first */
    if (/^\s*(?:>|&gt;)\s?/.test(line)) {
      var q = [];
      while (i < lines.length && /^\s*(?:>|&gt;)\s?/.test(lines[i])) {
        q.push(lines[i].replace(/^\s*(?:>|&gt;)\s?/, ""));
        i++;
      }
      out.push('<blockquote class="md-quote">' + q.join("<br>") + "</blockquote>");
      continue;
    }

    /* unordered list */
    if (/^\s*[-*]\s+/.test(line)) {
      var ul = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { ul.push("<li>" + lines[i].replace(/^\s*[-*]\s+/, "") + "</li>"); i++; }
      out.push('<ul class="md-list">' + ul.join("") + "</ul>");
      continue;
    }

    /* ordered list */
    if (/^\s*\d+\.\s+/.test(line)) {
      var ol = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { ol.push("<li>" + lines[i].replace(/^\s*\d+\.\s+/, "") + "</li>"); i++; }
      out.push('<ol class="md-list">' + ol.join("") + "</ol>");
      continue;
    }

    /* blank line */
    if (!line.trim()) { i++; continue; }

    /* paragraph */
    var para = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*[-*]\s|\s*\d+\.\s|\s*(?:>|&gt;)|\s*\|)/.test(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    out.push('<p class="md-p">' + para.join("<br>") + "</p>");
  }

  var html = out.join("\n");
  html = html.replace(/\u0001(\d+)\u0001/g, function (_, n) { return '<code class="md-code">' + codes[+n] + "</code>"; });
  return html;
}

/* a one-line preview for card grids */
function mdPreview(src, len) {
  var t = String(src || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return t.slice(0, len || 110) + (t.length > (len || 110) ? "…" : "");
}


async function loadPresence(username) {
  var box = document.getElementById("pdmPresence");
  if (!box) return;
  box.className = "pdm-presence";
  box.innerHTML = '<span class="pres-dot"></span><span class="pres-text">Checking...</span>';
  try {
    var r = await fetch(API + "/api/presence/" + encodeURIComponent(username));
    var d = await r.json();
    if (!r.ok) throw new Error("failed");
    var text = d.label || (d.state === "launcher" ? "In FearLauncher"
             : d.state === "website" ? "Online on the website" : "Offline");
    box.className = "pdm-presence state-" + (d.state || "offline");
    box.innerHTML = (d.state === "launcher" ? '<i class="fas fa-gamepad" style="color:#6d28d9"></i>' : '<span class="pres-dot"></span>') +
      '<span class="pres-text">' + text + '</span>';
  } catch (e) {
    box.className = "pdm-presence state-offline";
    box.innerHTML = '<span class="pres-dot"></span><span class="pres-text">Offline</span>';
  }
}

async function loadSocial(username) {
  var fList = document.getElementById("pdmFollowerList");
  var gList = document.getElementById("pdmFollowingList");
  function chips(rows, emptyText) {
    if (!rows || !rows.length) return '<span class="pdm-social-empty">' + emptyText + '</span>';
    return rows.slice(0, 12).map(function (u) {
      var name = u.username || u;
      return '<button data-player="' + name + '">' + name + '</button>';
    }).join("");
  }
  try {
    var r1 = await fetch(API + "/api/followers/" + encodeURIComponent(username));
    var d1 = await r1.json();
    var followers = d1.followers || d1.users || [];
    if (fList) fList.innerHTML = chips(followers, "Nobody yet.");
    var fc = document.getElementById("pdmFollowerCount");
    if (fc) fc.textContent = fmtNum(d1.count != null ? d1.count : followers.length);
  } catch (e) { if (fList) fList.innerHTML = '<span class="pdm-social-empty">Could not load.</span>'; }
  try {
    var r2 = await fetch(API + "/api/following/" + encodeURIComponent(username));
    var d2 = await r2.json();
    var following = d2.following || d2.users || [];
    if (gList) gList.innerHTML = chips(following, "Not following anyone.");
    var gc = document.getElementById("pdmFollowingCount");
    if (gc) gc.textContent = fmtNum(d2.count != null ? d2.count : following.length);
  } catch (e) { if (gList) gList.innerHTML = '<span class="pdm-social-empty">Could not load.</span>'; }
}

function notifIcon(kind) {
  var k = String(kind || "").toLowerCase();
  if (k.indexOf("follow") !== -1) return "fa-user-plus";
  if (k.indexOf("message") !== -1 || k.indexOf("chat") !== -1) return "fa-comment";
  if (k.indexOf("coin") !== -1) return "fa-coins";
  if (k.indexOf("badge") !== -1 || k.indexOf("achiev") !== -1) return "fa-trophy";
  return "fa-bell";
}

async function loadNotifications() {
  var token = getToken();
  var dot = document.getElementById("notifDot");
  var list = document.getElementById("notifList");
  if (!token) { if (dot) dot.hidden = true; return; }
  try {
    var r = await fetch(API + "/api/notifications", { headers: { Authorization: "Bearer " + token } });
    var data = await r.json();
    var rows = data.notifications || data.items || [];
    var unread = rows.filter(function (n) { return !n.read; }).length;
    if (dot) { dot.hidden = unread === 0; dot.textContent = unread > 9 ? "9+" : String(unread); }
    if (list) {
      list.innerHTML = rows.length ? rows.slice(0, 20).map(function (n) {
        return '<div class="notif-row' + (n.read ? "" : " unread") + '">' +
          '<i class="fas ' + notifIcon(n.type || n.kind) + '"></i>' +
          '<div><b>' + (n.title || n.type || "Update") + '</b>' +
          (n.body || n.message ? '<div>' + (n.body || n.message) + '</div>' : "") +
          '<time>' + (n.createdAt ? new Date(n.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "") + '</time></div></div>';
      }).join("") : '<div class="search-empty">Nothing yet.</div>';
    }
  } catch (e) {
    if (dot) dot.hidden = true;
    if (list) list.innerHTML = '<div class="search-empty">Could not load notifications.</div>';
  }
}

async function markNotificationsRead() {
  var token = getToken();
  if (!token) return;
  try {
    await fetch(API + "/api/notifications/read", { method: "POST", headers: { Authorization: "Bearer " + token } });
    loadNotifications();
  } catch (e) {}
}

function messageToast(text, onClick) {
  var el = document.getElementById("msgToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "msgToast";
    el.className = "msg-toast";
    document.body.appendChild(el);
  }
  el.innerHTML = '<i class="fas fa-comment-dots"></i><span>' + text + "</span>";
  el.onclick = function () { el.classList.remove("show"); if (onClick) onClick(); };
  el.classList.add("show");
  clearTimeout(el.__t);
  el.__t = setTimeout(function () { el.classList.remove("show"); }, 6000);
}

async function pollUnread(announce) {
  var token = getToken();
  if (!token) return;
  try {
    var r = await fetch(API + "/api/chat/unread", { headers: { Authorization: "Bearer " + token } });
    var d = await r.json();
    if (!r.ok) return;
    var total = d.total || 0;
    if (total > 0) {
      var first = (d.conversations && d.conversations[0]) || null;
      var text = (total === 1 && first) ? "New message from " + first.with : "You have " + total + " new messages";
      var navBadge = document.getElementById("dmNavBadge");
      if (navBadge) { navBadge.hidden = false; navBadge.textContent = total > 9 ? "9+" : String(total); }
      if (announce) messageToast(text, function () {
        if (!first) return;
        openDm(first.with);
      });
    }
  } catch (e) {}
}


document.addEventListener("click", function (e) {
  var bell = e.target.closest && e.target.closest("#notifBtn");
  if (bell) {
    var panel = document.getElementById("notifPanel");
    if (panel) { panel.hidden = !panel.hidden; if (!panel.hidden) loadNotifications(); }
    return;
  }
  if (e.target.closest && e.target.closest("#notifReadAll")) { markNotificationsRead(); return; }
  var p2 = document.getElementById("notifPanel");
  if (p2 && !p2.hidden && !e.target.closest("#notifPanel") && !e.target.closest("#notifBtn")) p2.hidden = true;
});


/* ============================================================
   MESSAGES DASHBOARD — two pane inbox
   ============================================================ */
var dmActive = null;
var dmRows = [];

function dmTime(at) {
  if (!at) return "";
  var d = new Date(at);
  var today = new Date();
  var sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function dmFaceHtml(p, size) {
  var src = headUrlFor(p || {});
  /* skins change — always ask for a fresh copy so the current one shows */
  if (src.indexOf("/skins/") === 0) src += (src.indexOf("?") === -1 ? "?" : "&") + "t=" + Date.now();
  return '<img alt="" src="' + src + '" loading="lazy" ' +
    'onerror="this.onerror=null;this.src=\'' + STEVE_HEAD + '\'">';
}

async function loadInbox() {
  var list = document.getElementById("dmList");
  var badge = document.getElementById("dmUnreadTotal");
  var navBadge = document.getElementById("dmNavBadge");
  var token = getToken();
  if (!list) return;
  if (!token) { list.innerHTML = '<div class="search-empty">Sign in to see your messages.</div>'; return; }

  try {
    var r = await fetch(API + "/api/chat", { headers: { Authorization: "Bearer " + token } });
    var data = await r.json();
    dmRows = data.conversations || [];

    var unread = {};
    var total = 0;
    try {
      var ur = await fetch(API + "/api/chat/unread", { headers: { Authorization: "Bearer " + token } });
      var ud = await ur.json();
      if (ur.ok) {
        total = ud.total || 0;
        (ud.conversations || []).forEach(function (c) { unread[String(c.with).toLowerCase()] = c.count; });
      }
    } catch (e) {}

    /* attach the per-conversation counts to the rows */
    dmRows.forEach(function (c) {
      c.unread = unread[String(c.with).toLowerCase()] || 0;
    });

    loadOnlineFriends();
    if (badge) { badge.hidden = total === 0; badge.textContent = total; }
    if (navBadge) { navBadge.hidden = total === 0; navBadge.textContent = total > 9 ? "9+" : String(total); }

    dmRenderList();
  } catch (e) {
    list.innerHTML = '<div class="search-empty">Could not load your chats.</div>';
  }
}

function dmRenderList() {
  var list = document.getElementById("dmList");
  var q = (document.getElementById("dmSearch") || {}).value || "";
  if (!list) return;

  var rows = dmRows.filter(function (c) {
    return !q || String(c.with).toLowerCase().indexOf(q.trim().toLowerCase()) !== -1;
  });

  if (!rows.length) {
    list.innerHTML = '<div class="search-empty">' + (dmRows.length ? "No match." : "No chats yet. Open a player and hit Chat.") + '</div>';
    return;
  }

  list.innerHTML = rows.map(function (c) {
    var unread = c.unread || 0;
    if (c.kind === "group") {
      return '<button class="dm-row" data-group="' + c.groupId + '" data-name="' + c.with + '">' +
        '<span class="dm-row-face"><i class="fas fa-users"></i></span>' +
        '<span class="dm-row-meta"><b>' + c.with + '</b><span>' + (c.last || "").slice(0, 40) + '</span></span>' +
        '<span style="font-size:10px;color:var(--ink-3);font-weight:800">' + dmTime(c.at) + '</span></button>';
    }
    return '<button class="dm-row' + (dmActive === c.with ? " on" : "") + '" data-dm="' + c.with + '">' +
      '<span class="dm-row-face">' + dmFaceHtml(c) + '</span>' +
      '<span class="dm-row-meta"><b>' + c.with + '</b><span>' + (c.last || "").slice(0, 40) + '</span></span>' +
      '<span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">' +
        '<span style="font-size:10px;color:var(--ink-3);font-weight:800">' + dmTime(c.at) + '</span>' +
        (unread ? '<span class="dm-row-badge">' + (unread > 9 ? "9+" : unread) + '</span>' : "") +
      '</span></button>';
  }).join("");
}

async function openDm(username) {
  if (!username) return;
  dmKind = "dm";
  dmGroupId = null;
  dmActive = username;
  showSection("messages");

  var wrap = document.getElementById("dmWrap");
  if (wrap) wrap.classList.add("thread-open");
  var thread = document.getElementById("dmThread");
  var empty = document.getElementById("dmEmpty");
  if (thread) thread.hidden = false;
  if (empty) empty.hidden = true;

  var nameEl = document.getElementById("dmName");
  if (nameEl) nameEl.textContent = username;
  var face = document.getElementById("dmFace");
  if (face) face.innerHTML = dmFaceHtml({ username: username });

  dmRenderList();
  dmLoadPresence(username);
  await dmLoadThread(username);
  loadInbox();
}

async function dmLoadPresence(username) {
  var el = document.getElementById("dmPresence");
  if (!el) return;
  el.className = "dm-presence";
  el.textContent = "checking...";
  try {
    var r = await fetch(API + "/api/presence/" + encodeURIComponent(username));
    var d = await r.json();
    if (!r.ok) throw new Error("x");
    el.className = "dm-presence " + (d.state === "launcher" ? "launcher" : d.state === "website" ? "online" : "");
    el.textContent = d.state === "launcher" ? "in FearLauncher" : d.state === "website" ? "online" : "offline";
  } catch (e) {
    el.textContent = "offline";
  }
}

async function dmLoadThread(username) {
  var body = document.getElementById("dmBody");
  var token = getToken();
  if (!body) return;
  if (!token) { body.innerHTML = '<div class="search-empty">Sign in to chat.</div>'; return; }
  body.innerHTML = '<div class="search-empty">Loading...</div>';

  try {
    var r = await fetch(API + "/api/chat/" + encodeURIComponent(username), { headers: { Authorization: "Bearer " + token } });
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "failed");
    var msgs = data.messages || [];

    /* the API hands us the other player's current head */
    if (data.them) {
      var faceEl = document.getElementById("dmFace");
      if (faceEl) faceEl.innerHTML = dmFaceHtml(data.them);
      var nameEl = document.getElementById("dmName");
      if (nameEl && data.them.displayName) nameEl.textContent = data.them.displayName;
    }

    body.innerHTML = msgs.length ? msgs.map(dmBubbleHtml).join("") : '<div class="search-empty">No messages yet. Say hi.</div>';
    body.scrollTop = body.scrollHeight;
  } catch (e) {
    body.innerHTML = '<div class="search-empty">Could not load this chat.</div>';
  }
}

async function dmSend() {
  var input = document.getElementById("dmText");
  var msg = document.getElementById("dmMsg");
  var token = getToken();
  if (!input || !token || !dmActive) return;
  var text = input.value.trim();
  if (!text) return;
  input.value = "";
  try {
    var r = await fetch(API + "/api/chat/" + encodeURIComponent(dmActive), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ text: text }),
    });
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "failed");
    if (msg) { msg.className = "msg success"; msg.textContent = ""; }
    dmLoadThread(dmActive);
  } catch (e) {
    if (msg) { msg.className = "msg error"; msg.textContent = e.message || "Message could not be sent."; }
  }
}


document.addEventListener("click", function (e) {
  var row = e.target.closest && e.target.closest("[data-dm]");
  if (row) { openDm(row.getAttribute("data-dm")); return; }

  if (e.target.closest && e.target.closest("#dmSend")) { dmSendCurrent(); return; }

  if (e.target.closest && e.target.closest("#dmBack")) {
    var wrap = document.getElementById("dmWrap");
    if (wrap) wrap.classList.remove("thread-open");
    return;
  }

  if (e.target.closest && e.target.closest("#dmOpenProfile")) {
    if (dmActive) { var who = dmActive; closePlayerDashboard(); openPlayerDashboard(who); }
    return;
  }
});

document.addEventListener("input", function (e) {
  if (e.target && e.target.id === "dmSearch") dmRenderList();
  if (e.target && e.target.id === "fbSearch") {
    clearTimeout(window.__fbT);
    window.__fbT = setTimeout(function () { loadFeedback(1); }, 250);
  }
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && e.target && e.target.id === "dmText") { e.preventDefault(); dmSendCurrent(); }
});


/* ============================================================
   MESSAGES v2 — friends strip, groups, reactions, reply, gift, SSE
   ============================================================ */
var dmKind = "dm";          // "dm" | "group"
var dmGroupId = null;
var dmReply = null;
var dmTypingTimer = null;
var dmLastTyping = 0;

async function loadOnlineFriends() {
  var strip = document.getElementById("dmFriends");
  var token = getToken();
  if (!strip || !token) return;
  try {
    var r = await fetch(API + "/api/friends/online", { headers: { Authorization: "Bearer " + token } });
    var d = await r.json();
    var friends = d.friends || [];
    strip.innerHTML = friends.slice(0, 14).map(function (f) {
      return '<button class="dm-friend" data-dm="' + f.username + '" title="' + f.username + ' (' + f.state + ')">' +
        '<span>' + dmFaceHtml(f) + '</span><small>' + f.username.slice(0, 7) + '</small></button>';
    }).join("");
  } catch (e) { strip.innerHTML = ""; }
}

function dmBubbleHtml(m) {
  var quote = m.replyTo
    ? '<div class="dm-quote"><b>' + (m.replyTo.from || "") + '</b> ' + (m.replyTo.text || "").slice(0, 90) + '</div>'
    : "";
  var gift = m.gift ? '<div class="dm-gift-badge"><i class="fas fa-coins"></i> ' + fmtNum(m.gift) + ' coins</div>' : "";
  var tick = m.mine ? '<span class="tick">' + (m.seen ? "Seen" : "Sent") + "</span>" : "";
  var reacts = (m.reactions || []).length
    ? '<div class="dm-reactions">' + m.reactions.map(function (r) { return '<span>' + r.emoji + "</span>"; }).join("") + "</div>"
    : "";
  var bar = '<div class="dm-react-bar">' +
    ["👍", "🔥", "😂", "❤️"].map(function (e) {
      return '<button data-react="' + e + '" data-msg="' + m.id + '">' + e + "</button>";
    }).join("") +
    '<button data-replymsg="' + m.id + '" data-replyfrom="' + (m.from || "") + '" data-replytext="' + (m.text || "").replace(/"/g, "&quot;").slice(0, 90) + '" title="Reply">↩</button>' +
    "</div>";

  return '<div class="dm-bubble' + (m.mine ? " mine" : "") + '" data-id="' + m.id + '">' + bar + quote + gift + m.text + tick +
    '<time>' + dmTime(m.at) + '</time>' + reacts + "</div>";
}

async function openGroup(id, name) {
  dmKind = "group";
  dmGroupId = id;
  dmActive = null;
  showSection("messages");
  var wrap = document.getElementById("dmWrap");
  if (wrap) wrap.classList.add("thread-open");
  document.getElementById("dmThread").hidden = false;
  document.getElementById("dmEmpty").hidden = true;
  document.getElementById("dmName").textContent = name || "Group";
  var face = document.getElementById("dmFace");
  if (face) face.innerHTML = '<i class="fas fa-users"></i>';
  var pres = document.getElementById("dmPresence");
  if (pres) { pres.className = "dm-presence"; pres.textContent = "group chat"; }

  var token = getToken();
  var body = document.getElementById("dmBody");
  body.innerHTML = '<div class="search-empty">Loading...</div>';
  try {
    var r = await fetch(API + "/api/chat/group/" + encodeURIComponent(id), { headers: { Authorization: "Bearer " + token } });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    var msgs = d.messages || [];
    body.innerHTML = msgs.length ? msgs.map(dmBubbleHtml).join("") : '<div class="search-empty">No messages yet. Say hi.</div>';
    body.scrollTop = body.scrollHeight;
  } catch (e) {
    body.innerHTML = '<div class="search-empty">Could not load this group.</div>';
  }
}

async function dmSendCurrent() {
  var input = document.getElementById("dmText");
  var msg = document.getElementById("dmMsg");
  var token = getToken();
  if (!input || !token) return;
  var text = input.value.trim();
  if (!text) return;
  input.value = "";

  var url = dmKind === "group"
    ? API + "/api/chat/group/" + encodeURIComponent(dmGroupId)
    : API + "/api/chat/" + encodeURIComponent(dmActive);

  var payload = { text: text };
  if (dmReply && dmKind === "dm") payload.replyTo = dmReply;

  try {
    var r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(payload),
    });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    dmReply = null;
    var bar = document.getElementById("dmReplyBar");
    if (bar) bar.hidden = true;
    if (msg) { msg.className = "msg success"; msg.textContent = ""; }
    if (dmKind === "group") openGroup(dmGroupId, document.getElementById("dmName").textContent);
    else dmLoadThread(dmActive);
  } catch (e) {
    if (msg) { msg.className = "msg error"; msg.textContent = e.message || "Message could not be sent."; }
  }
}

function dmShowTyping(who) {
  var el = document.getElementById("dmTyping");
  if (!el) return;
  el.hidden = false;
  el.textContent = who + " is typing...";
  clearTimeout(el.__t);
  el.__t = setTimeout(function () { el.hidden = true; }, 2600);
}

function dmSendTyping() {
  var token = getToken();
  if (!token || dmKind !== "dm" || !dmActive) return;
  var now = Date.now();
  if (now - dmLastTyping < 2200) return;
  dmLastTyping = now;
  fetch(API + "/api/chat/" + encodeURIComponent(dmActive) + "/typing", {
    method: "POST",
    headers: { Authorization: "Bearer " + token },
  }).catch(function () {});
}

async function dmGift() {
  var token = getToken();
  if (!token || dmKind !== "dm" || !dmActive) return;
  var amount = window.prompt("How many coins do you want to send to " + dmActive + "?", "50");
  if (!amount) return;
  try {
    var r = await fetch(API + "/api/chat/" + encodeURIComponent(dmActive) + "/gift", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ amount: parseInt(amount, 10) || 0 }),
    });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    messageToast("Sent " + amount + " coins to " + dmActive);
    if (d.coins != null) { var c = document.getElementById("dashCoins"); if (c) c.textContent = fmtNum(d.coins); }
    dmLoadThread(dmActive);
  } catch (e) {
    roleToast(e.message || "Could not send coins.");
  }
}

async function dmReact(msgId, emoji) {
  var token = getToken();
  if (!token || !msgId) return;
  try {
    await fetch(API + "/api/chat/message/" + encodeURIComponent(msgId) + "/react", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ emoji: emoji }),
    });
    if (dmKind === "group") openGroup(dmGroupId, document.getElementById("dmName").textContent);
    else if (dmActive) dmLoadThread(dmActive);
  } catch (e) {}
}

function startChatStream() {
  var token = getToken();
  if (!token || !window.EventSource) return;
  if (window.__chatStream) { try { window.__chatStream.close(); } catch (e) {} }

  var es = new EventSource(API + "/api/chat/stream?token=" + encodeURIComponent(token));
  es.addEventListener("message", function (ev) {
    var d = {};
    try { d = JSON.parse(ev.data || "{}"); } catch (e) {}
    if (dmKind === "dm" && dmActive && d.from && String(d.from).toLowerCase() === String(dmActive).toLowerCase()) {
      dmLoadThread(dmActive);
    }
    loadInbox();
    pollUnread(true);
  });
  es.addEventListener("typing", function (ev) {
    var d = {};
    try { d = JSON.parse(ev.data || "{}"); } catch (e) {}
    if (dmActive && d.from && String(d.from).toLowerCase() === String(dmActive).toLowerCase()) dmShowTyping(d.from);
  });
  window.__chatStream = es;
}

/* ---------- studio: featured project + notification prefs ---------- */
var STUDIO_FRAMES = ["none", "violet", "cyan", "lime", "gold", "rose"];
var STUDIO_THEMES = ["bloom", "aurora", "ember", "ocean", "mono", "neon"];

function studioExtraFill(p) {
  var f = p.featuredProject || {};
  var set = function (id, v) { var el = document.getElementById(id); if (el) el.value = v || ""; };
  set("featName", f.name);
  set("featCat", f.category);
  set("featLink", f.link);

  /* the newer customisation fields */
  var setVal = function (id, v) { var el = document.getElementById(id); if (el) el.value = v || ""; };
  setVal("custPronouns", p.pronouns);
  setVal("custTimezone", p.timezone);
  setVal("custBlock", p.favouriteBlock);
  setVal("custMob", p.favouriteMob);
  setVal("custDiscordTag", p.discordTag);
  setVal("custLanguages", (p.languages || []).join(", "));

  var layoutEl = document.getElementById("custLayout");
  if (layoutEl) layoutEl.value = p.layout === "compact" ? "compact" : "hero";

  document.querySelectorAll("[data-look]").forEach(function (b) {
    b.classList.toggle("on", (p.lookingFor || []).indexOf(b.getAttribute("data-look")) !== -1);
  });

  var frames = document.getElementById("custFrames");
  if (frames) {
    frames.innerHTML = STUDIO_FRAMES.map(function (f) {
      return '<button type="button" class="swatch frame-' + f + (p.avatarFrame === f ? " on" : "") + '" data-frame="' + f + '" title="' + f + '"></button>';
    }).join("");
  }
  var themes = document.getElementById("custThemes");
  if (themes) {
    themes.innerHTML = STUDIO_THEMES.map(function (t) {
      return '<button type="button" class="swatch theme-' + t + (p.cardTheme === t ? " on" : "") + '" data-theme="' + t + '" title="' + t + '"></button>';
    }).join("");
  }

  var priv = p.privacy || {};
  ["followers", "coins", "joined", "activity"].forEach(function (k) {
    var el = document.getElementById("priv" + k.charAt(0).toUpperCase() + k.slice(1));
    if (el) el.checked = priv[k] !== false;
  });

  var prefs = p.notifyPrefs || {};
  var chk = function (id, v) { var el = document.getElementById(id); if (el) el.checked = v !== false; };
  chk("prefMessages", prefs.messages);
  chk("prefFollows", prefs.follows);
  chk("prefCoins", prefs.coins);
  chk("prefBadges", prefs.badges);
}


document.addEventListener("click", function (e) {
  var g = e.target.closest && e.target.closest("[data-group]");
  if (g) { openGroup(g.getAttribute("data-group"), g.getAttribute("data-name")); return; }

  if (e.target.closest && e.target.closest("#dmNewGroup")) {
    var ov = document.getElementById("groupOverlay");
    if (ov) { ov.classList.add("open"); ov.setAttribute("aria-hidden", "false"); }
    return;
  }
  if (e.target.closest && e.target.closest("#groupClose")) {
    var ov2 = document.getElementById("groupOverlay");
    if (ov2) { ov2.classList.remove("open"); ov2.setAttribute("aria-hidden", "true"); }
    return;
  }
  if (e.target.closest && e.target.closest("#groupCreate")) {
    var token = getToken();
    var msg = document.getElementById("groupMsg");
    var name = (document.getElementById("groupName") || {}).value || "";
    var members = ((document.getElementById("groupMembers") || {}).value || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    fetch(API + "/api/chat/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ name: name, members: members }),
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.d.error || "failed");
        if (msg) { msg.className = "msg success"; msg.textContent = "Group created."; }
        document.getElementById("groupOverlay").classList.remove("open");
        loadInbox();
        openGroup(res.d.group.id, res.d.group.name);
      })
      .catch(function (err) { if (msg) { msg.className = "msg error"; msg.textContent = err.message; } });
    return;
  }

  if (e.target.closest && e.target.closest("#dmGift")) { dmGift(); return; }

  var react = e.target.closest && e.target.closest("[data-react]");
  if (react) { dmReact(react.getAttribute("data-msg"), react.getAttribute("data-react")); return; }

  var rep = e.target.closest && e.target.closest("[data-replymsg]");
  if (rep) {
    dmReply = { id: rep.getAttribute("data-replymsg"), from: rep.getAttribute("data-replyfrom"), text: rep.getAttribute("data-replytext") };
    var bar = document.getElementById("dmReplyBar");
    if (bar) {
      bar.hidden = false;
      document.getElementById("dmReplyWho").textContent = dmReply.from;
      document.getElementById("dmReplyText").textContent = dmReply.text.slice(0, 60);
    }
    return;
  }
  if (e.target.closest && e.target.closest("#dmReplyCancel")) {
    dmReply = null;
    var bar2 = document.getElementById("dmReplyBar");
    if (bar2) bar2.hidden = true;
    return;
  }
});

document.addEventListener("input", function (e) {
  if (e.target && e.target.id === "dmText") dmSendTyping();
});


/* keep inbox + thread faces current — a player may upload a new skin */
function refreshDmFaces() {
  if (!document.getElementById("messages")) return;
  if (dmActive && document.getElementById("dmThread") && !document.getElementById("dmThread").hidden) {
    var faceEl = document.getElementById("dmFace");
    var row = null;
    for (var i = 0; i < dmRows.length; i++) {
      if (String(dmRows[i].with).toLowerCase() === String(dmActive).toLowerCase()) { row = dmRows[i]; break; }
    }
    if (faceEl && row) faceEl.innerHTML = dmFaceHtml(row);
  }
  dmRenderList();
  loadOnlineFriends();
}

function startFaceRefresh() {
  clearInterval(window.__faceTimer);
  window.__faceTimer = setInterval(refreshDmFaces, 60000);
}


/* ============================================================
   ANNOUNCEMENT + FEATURE TOUR
   ============================================================ */
var annData = null;
var tourStep = 0;

function annSeenKey(id) { return "annSeen:" + id; }


/* Built-in copy of the announcement: if /api/announcement is unreachable
   (server not restarted, old deploy, offline) the card still shows. */
var ANN_FALLBACK = {
  id: "live-2026-12-07",
  version: "v1.0",
  title: "CraftynMC is live",
  subtitle: "Maintenance is over. Everything is back, and a lot of it is new.",
  body: "FearLauncher, the 3D skin studio, the store, the weekly coin races and a full messaging system are all online again.",
  features: [
    { icon: "fa-rocket", demo: "launcher", title: "FearLauncher, one tap away", desc: "Our Android client for Minecraft: Java Edition. One download, one login, and your skin, cape, cosmetics and mods are inside." },
    { icon: "fa-shirt", demo: "studio", title: "3D skin and cape studio", desc: "Paint a skin, hang a cape, and see it on a rotating 3D character before saving." },
    { icon: "fa-cube", demo: "store", title: "Store with real counts", desc: "Mods, plugins, resource packs and shaders with versions, downloads and ratings straight from the database." },
    { icon: "fa-ranking-star", demo: "leaderboard", title: "Weekly coin races", desc: "Top three take 1000, 500 and 100 coins every Monday, with past winners kept in the history." },
    { icon: "fa-clock", demo: "clock", title: "Time on FearLauncher board", desc: "A second board for players who live in the launcher. Hours reset every Monday." },
    { icon: "fa-comment-dots", demo: "chat", title: "Messages that feel like an app", desc: "Inbox with real heads, group chats, reactions, replies, seen ticks and coin gifting in real time." },
    { icon: "fa-users", demo: "profile", title: "Profiles people want to visit", desc: "A 3D character dashboard, badges from real activity, a featured project and followers." },
    { icon: "fa-coins", demo: "coins", title: "Coins you can actually use", desc: "Daily rewards, bonus drops, referrals and leaderboard prizes, all in your wallet history." },
  ],
};

async function loadAnnouncement(force) {
  var a = null;

  try {
    var r = await fetch(API + "/api/announcement");
    if (r.ok) {
      var d = await r.json();
      a = (d && d.announcement) || null;
    }
  } catch (e) {
    a = null;
  }

  /* API missing (old deploy / server not restarted) -> built-in copy */
  annData = a || ANN_FALLBACK;
  if (!a && window.console) {
    console.warn("[CraftynMC] /api/announcement unavailable — showing the built-in announcement.");
  }

  renderAnnouncement(annData);

  var seen = false;
  try { seen = localStorage.getItem(annSeenKey(annData.id)) === "1"; } catch (e) {}

  /* never auto-open on the login/landing page: the overlay blocked every click
     for a new visitor. It only opens after sign-in, or when ?announce=1 asks */
  var signedIn = false;
  try { signedIn = !!localStorage.getItem("token"); } catch (e) {}

  if (force || (!seen && signedIn)) {
    setTimeout(function () { openAnnouncement(); }, force ? 0 : 1400);
  }
}

function renderAnnouncement(a) {
  var t = document.getElementById("annTitle");
  var sub = document.getElementById("annSub");
  var txt = document.getElementById("annText");
  var grid = document.getElementById("annGrid");
  if (t) t.textContent = a.title || "CraftynMC is live";
  if (sub) sub.textContent = a.subtitle || "";
  if (txt) txt.textContent = a.body || "";

  if (grid) {
    grid.innerHTML = (a.features || []).slice(0, 4).map(function (f, i) {
      return '<div class="ann-card" style="animation-delay:' + (80 + i * 70) + 'ms">' +
        '<i class="fas ' + (f.icon || "fa-star") + '"></i>' +
        '<div><b>' + f.title + '</b><span>' + f.desc + '</span></div></div>';
    }).join("");
  }
}

function openAnnouncement() {
  var ov = document.getElementById("annOverlay");
  if (!ov) return;
  ov.classList.add("open");
  ov.setAttribute("aria-hidden", "false");
}

function closeAnnouncement(markSeen) {
  var ov = document.getElementById("annOverlay");
  if (ov) { ov.classList.remove("open"); ov.setAttribute("aria-hidden", "true"); }
  if (markSeen && annData) {
    try { localStorage.setItem(annSeenKey(annData.id), "1"); } catch (e) {}
  }
}

/* what each demo teaches, three short bullets per feature */
var TOUR_POINTS = {
  launcher: ["One APK, no extra downloads", "Sign in with your CraftynMC account", "Skin, cape and mods arrive automatically"],
  studio: ["Paint on a 64x64 skin canvas", "Slim (Alex) and classic (Steve) both supported", "See it on a rotating 3D model before saving"],
  store: ["Versions, downloads and ratings per project", "Free or coin-priced, your choice", "Counts come straight from the database"],
  leaderboard: ["Coins earned this week only", "Top three take 1000 / 500 / 100", "Past winners stay in the history"],
  clock: ["Counted while the launcher is open", "Resets every Monday", "Runs next to the coin board"],
  chat: ["Real-time messages with seen ticks", "Groups, reactions and quoted replies", "Threads clean up 7 days after the last reply"],
  profile: ["3D character on your dashboard", "Badges earned from real activity", "Followers, featured project and links"],
  coins: ["Daily rewards and bonus drops", "Referrals and leaderboard prizes", "Every credit and debit in your history"],
};

function tourDemoHtml(kind) {
  switch (kind) {
    case "launcher":
      return '<div class="d-phone"><div class="d-phone-screen"><i class="fas fa-rocket"></i>' +
        '<b>FearLauncher</b><small>Android 8+ · signed APK</small>' +
        '<div class="d-progress"><span></span></div></div></div>';
    case "studio":
      return '<div class="d-skin"><span></span><span></span><span></span></div>' +
        '<div class="d-swatches"><i></i><i></i><i></i><i></i></div>';
    case "store":
      return '<div class="d-store">' +
        '<div class="d-item"><i class="fas fa-cube"></i><div><b>OptiFine HD</b><br><small>1.20.4 · 4.5★</small></div><em>820</em></div>' +
        '<div class="d-item"><i class="fas fa-sun"></i><div><b>Iris Shaders</b><br><small>1.20.1 · 4.7★</small></div><em>640</em></div>' +
        '<div class="d-item"><i class="fas fa-plug"></i><div><b>EssentialsX</b><br><small>1.19.4 · 4.2★</small></div><em>410</em></div></div>';
    case "leaderboard":
      return '<div class="d-board"><div class="d-bar"><b>2</b></div><div class="d-bar"><b>1</b></div><div class="d-bar"><b>3</b></div></div>';
    case "clock":
      return '<div class="d-clock"><div class="d-hand"></div></div>';
    case "chat":
      return '<div class="d-chat"><div class="d-bub them">nice base!</div>' +
        '<div class="d-bub me">thanks, join the party</div>' +
        '<div class="d-bub them">on my way</div>' +
        '<div class="d-typing"><i></i><i></i><i></i></div></div>';
    case "profile":
      return '<div class="d-profile"><div class="d-ava">S</div>' +
        '<div class="d-badges"><span>Early player</span><span>10k club</span><span>Popular</span></div></div>';
    default:
      return '<div class="d-wallet"><div class="d-coin-stack"><div class="d-coin">C</div><div class="d-coin">C</div><div class="d-coin">C</div></div>' +
        '<div class="d-plus">+50</div></div>';
  }
}

function tourRender() {
  if (!annData || !annData.features) return;
  var list = annData.features;
  tourStep = Math.max(0, Math.min(list.length - 1, tourStep));
  var f = list[tourStep];
  var kind = f.demo || "coins";

  var title = document.getElementById("tourTitle");
  var desc = document.getElementById("tourDesc");
  var kicker = document.getElementById("tourKicker");
  var count = document.getElementById("tourCount");
  var bar = document.getElementById("tourBar");
  var chapters = document.getElementById("tourChapters");
  var points = document.getElementById("tourPoints");
  var demo = document.getElementById("tourDemo");
  var prev = document.getElementById("tourPrev");
  var next = document.getElementById("tourNext");

  if (kicker) kicker.textContent = String(tourStep + 1).padStart(2, "0") + " — " + (f.title || "").split(",")[0];
  if (title) title.textContent = f.title;
  if (desc) desc.textContent = f.desc;
  if (count) count.textContent = (tourStep + 1) + " / " + list.length;
  if (bar) bar.style.width = Math.round(((tourStep + 1) / list.length) * 100) + "%";

  var text = document.getElementById("tourText");
  if (text) {
    text.classList.remove("slide-in");
    void text.offsetWidth;
    text.classList.add("slide-in");
  }

  if (points) {
    var bullets = TOUR_POINTS[kind] || [];
    points.innerHTML = bullets.map(function (b, i) {
      return '<li style="animation-delay:' + (90 + i * 90) + 'ms"><i class="fas fa-check"></i>' + b + "</li>";
    }).join("");
  }

  if (demo) demo.innerHTML = tourDemoHtml(kind);

  if (chapters) {
    chapters.innerHTML = list.map(function (x, i) {
      return '<li><button data-chapter="' + i + '" class="' + (i === tourStep ? "on" : "") + '">' +
        '<i class="fas ' + (x.icon || "fa-star") + '"></i>' + (x.title || "Feature").split(",")[0] +
        '<em>' + String(i + 1).padStart(2, "0") + "</em></button></li>";
    }).join("");
  }

  if (prev) prev.disabled = tourStep === 0;
  if (next) next.innerHTML = tourStep === list.length - 1
    ? 'Finish <i class="fas fa-check"></i>'
    : 'Next <i class="fas fa-chevron-right"></i>';

  if (tourAuto) scheduleAuto();
}

/* ---- autoplay ---- */
var tourAuto = false;
var tourAutoTimer = null;

function scheduleAuto() {
  clearTimeout(tourAutoTimer);
  var btn = document.getElementById("tourAuto");
  if (btn) {
    btn.classList.toggle("on", tourAuto);
    btn.innerHTML = tourAuto ? '<i class="fas fa-pause"></i> Pause demo' : '<i class="fas fa-play"></i> Auto demo';
  }
  if (!tourAuto || !annData) return;
  tourAutoTimer = setTimeout(function () {
    if (!annData) return;
    if (tourStep >= annData.features.length - 1) { tourAuto = false; scheduleAuto(); return; }
    tourStep++;
    tourRender();
  }, 8000);
}

function tourGo(step) {
  tourStep = step;
  tourRender();
}

function startTour() {
  closeAnnouncement(true);
  tourStep = 0;
  tourAuto = false;
  var ov = document.getElementById("tourOverlay");
  if (ov) { ov.classList.add("open"); ov.setAttribute("aria-hidden", "false"); }
  tourRender();
}

function closeTour() {
  tourAuto = false;
  clearTimeout(tourAutoTimer);
  var ov = document.getElementById("tourOverlay");
  if (ov) { ov.classList.remove("open"); ov.setAttribute("aria-hidden", "true"); }
  if (annData) { try { localStorage.setItem(annSeenKey(annData.id), "1"); } catch (e) {} }
}


document.addEventListener("click", function (e) {
  if (e.target.closest && e.target.closest("#annClose")) { closeAnnouncement(true); return; }
  if (e.target.closest && e.target.closest("#annLater")) { closeAnnouncement(true); return; }
  if (e.target.closest && e.target.closest("#annTour")) { startTour(); return; }

  if (e.target.closest && e.target.closest("#tourSkip")) { closeTour(); return; }
  if (e.target.closest && e.target.closest("#tourPrev")) { tourStep--; tourRender(); return; }
  if (e.target.closest && e.target.closest("#tourNext")) {
    if (!annData) return;
    if (tourStep >= annData.features.length - 1) { closeTour(); }
    else { tourStep++; tourRender(); }
    return;
  }
});

document.addEventListener("keydown", function (e) {
  var tourOpen = document.getElementById("tourOverlay") && document.getElementById("tourOverlay").classList.contains("open");
  if (!tourOpen) return;
  if (e.key === "ArrowRight") { tourStep++; tourRender(); }
  if (e.key === "ArrowLeft") { tourStep--; tourRender(); }
  if (e.key === "Escape") closeTour();
});


document.addEventListener("click", async function (e) {
  if (!(e.target.closest && e.target.closest("#annBroadcast"))) return;
  var btn = document.getElementById("annBroadcast");
  var msg = document.getElementById("annBroadcastMsg");
  var token = getToken();
  if (!token) { if (msg) { msg.className = "msg error"; msg.textContent = "Admin login required."; } return; }

  btn.disabled = true;
  if (msg) { msg.className = "msg"; msg.textContent = "Sending..."; }
  try {
    var r = await fetch(API + "/admin/announce", { method: "POST", headers: { Authorization: "Bearer " + token } });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    if (msg) { msg.className = "msg success"; msg.textContent = "Sent to " + fmtNum(d.sent || 0) + " players."; }
    roleToast("Announcement sent to " + fmtNum(d.sent || 0) + " players");
  } catch (err) {
    if (msg) { msg.className = "msg error"; msg.textContent = err.message || "Could not send."; }
  } finally {
    btn.disabled = false;
  }
});


document.addEventListener("click", function (e) {
  var ch = e.target.closest && e.target.closest("[data-chapter]");
  if (ch) { tourGo(parseInt(ch.getAttribute("data-chapter"), 10) || 0); return; }

  if (e.target.closest && e.target.closest("#tourAuto")) {
    tourAuto = !tourAuto;
    scheduleAuto();
    return;
  }
});


/* ============================================================
   PROJECT DASHBOARD — every project gets a full page
   ============================================================ */
var projCurrent = null;

function projIconFor(cat) {
  return cat === "plugins" ? "fa-plug"
    : cat === "resources" ? "fa-box"
    : cat === "shaders" ? "fa-sun"
    : cat === "launcher" ? "fa-rocket"
    : cat === "capes" ? "fa-flag"
    : cat === "cosmetics" ? "fa-crown"
    : "fa-cube";
}

function projBytes(n) {
  var b = Number(n || 0);
  if (!b) return "—";
  if (b > 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + " MB";
  if (b > 1024) return Math.round(b / 1024) + " KB";
  return b + " B";
}

function projDate(d) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
  catch (e) { return "—"; }
}

async function openProject(id) {
  var ov = document.getElementById("projOverlay");
  if (!ov || !id || id === "undefined" || id === "null") return;
  projCurrent = id;
  ov.classList.add("open");
  ov.setAttribute("aria-hidden", "false");
  document.body.classList.add("nav-open");

  var desc = document.getElementById("projDesc");
  if (desc) desc.innerHTML = '<p class="md-p">Loading...</p>';

  try {
    var r = await fetch(API + "/api/assets/" + encodeURIComponent(id));
    var data = await r.json();
    if (!r.ok) throw new Error(data.error || "Project not found");
    var a = data.asset || {};

    /* hero */
    var art = document.getElementById("projArt");
    if (art) {
      var pic = a.iconUrl || a.previewUrl;
      art.innerHTML = pic
        ? '<img alt="" src="' + pic + '" onerror="this.remove()">'
        : '<i class="fas ' + projIconFor(a.category) + '"></i>';
    }
    var cat = document.getElementById("projCat");
    if (cat) cat.textContent = a.category || "project";
    var nm = document.getElementById("projName");
    if (nm) nm.textContent = a.name || "Project";
    var sub = document.getElementById("projSub");
    if (sub) sub.textContent = "v" + (a.version || "1.0.0") + " · updated " + projDate(a.updatedAt || a.createdAt);

    var stats = [];
    stats.push('<span><i class="fas fa-download"></i> ' + fmtNum(a.downloadsCount || 0) + " downloads</span>");
    stats.push('<span><i class="fas fa-eye"></i> ' + fmtNum(a.views || 0) + " views</span>");
    if (a.ratingCount) stats.push('<span><i class="fas fa-star"></i> ' + (Math.round((a.ratingAvg || 0) * 10) / 10) + " / 5 (" + a.ratingCount + ")</span>");
    if (a.uploadedBy) stats.push('<span><i class="fas fa-user"></i> ' + a.uploadedBy + "</span>");
    var st = document.getElementById("projStats");
    if (st) st.innerHTML = stats.join("");

    /* download box */
    var price = document.getElementById("projPrice");
    if (price) price.textContent = a.coinCost > 0 ? fmtNum(a.coinCost) + " coins" : "FREE";
    var btn = document.getElementById("projDownload");
    if (btn) {
      btn.innerHTML = '<i class="fas fa-download"></i> ' + (a.coinCost > 0 ? "Buy & download" : "Download");
      btn.onclick = function () { purchaseAndDownloadAsset(a._id || id); };
    }
    var note = document.getElementById("projNote");
    if (note) note.textContent = a.fileSize ? projBytes(a.fileSize) + " · safe to install" : "Safe to install";

    /* meta */
    var meta = [];
    meta.push(["Version", a.version || "1.0.0"]);
    if ((a.supportedVersions || []).length) meta.push(["Minecraft", a.supportedVersions.join(", ")]);
    if ((a.loaders || []).length) meta.push(["Loaders", a.loaders.join(", ")]);
    if (a.environment) meta.push(["Environment", a.environment]);
    if (a.licence) meta.push(["Licence", a.licence]);
    var mEl = document.getElementById("projMeta");
    if (mEl) {
      mEl.innerHTML = meta.map(function (m) {
        return '<div class="row"><b>' + m[0] + "</b><span>" + m[1] + "</span></div>";
      }).join("");
    }

    /* links */
    var links = (a.links || []).map(function (row) {
      var parts = String(row).split("|");
      var label = (parts[0] || "Link").trim();
      var url = (parts[1] || "").trim();
      if (!url) return "";
      return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
    }).join("");
    /* brand buttons: Discord, YouTube and the showcase video */
    var socialIcons = { discord: "fa-discord", youtube: "fa-youtube" };
    var socials = (a.socials || []).map(function (s) {
      /* `kind` is the current key; older rows stored it as `type` */
      var kind = String(s.kind || s.type || "").toLowerCase();
      if (!kind || !s.url) return "";
      var icon = socialIcons[kind] || "fa-link";
      return '<a class="proj-social brand-' + kind + '" href="' + s.url + '" target="_blank" rel="noopener noreferrer" title="' + kind + '" aria-label="' + kind + '"><i class="fab ' + icon + '"></i></a>';
    }).join("");

    if (a.videoUrl) {
      socials += '<a class="proj-social brand-youtube" href="' + a.videoUrl + '" target="_blank" rel="noopener noreferrer" title="Watch the video" aria-label="Watch the video"><i class="fas fa-play"></i></a>';
    }

    /* a pack points at its plugin */
    var related = "";
    if (a.relatedAsset) {
      related = '<div class="proj-related-link">' +
        '<b><i class="fas fa-link"></i> Built for ' + (a.relatedName || "its plugin") + '</b>' +
        '<span>This pack only shows its textures with the plugin installed.</span>' +
        '<div class="proj-related-actions">' +
        '<button data-project="' + a.relatedAsset + '"><i class="fas fa-plug"></i> Open the plugin</button>' +
        '<button class="secondary" data-related-download="' + a.relatedAsset + '"><i class="fas fa-download"></i> Download plugin</button>' +
        '</div></div>';
    }

    var lEl = document.getElementById("projLinks");
    if (lEl) lEl.innerHTML = socials + links + related;

    /* about */
    if (desc) desc.innerHTML = a.description ? renderMarkdown(a.description) : '<p class="md-p">No description provided.</p>';

    /* install steps */
    var steps = [];
    if (a.category === "plugins") {
      steps = [
        ["Download the jar", "Use the download button on the left. Paid projects need coins first."],
        ["Drop it in /plugins", "Put the .jar inside your server's plugins folder."],
        ["Restart the server", "Full restart, not /reload. Check the console for the plugin name."],
        ["Configure", "Most plugins create a config file on first run — edit it and restart again."],
      ];
    } else if (a.category === "mods") {
      steps = [
        ["Install a loader", "Fabric or Forge for " + ((a.supportedVersions || [])[0] || "your version") + "."],
        ["Download the jar", "Use the button on the left."],
        ["Drop it in /mods", "Place the file in .minecraft/mods."],
        ["Launch the game", "Pick the loader profile and start."],
      ];
    } else if (a.category === "shaders") {
      steps = [
        ["Install Iris or OptiFine", "Either one loads shader packs."],
        ["Download the pack", "Use the button on the left."],
        ["Open shaderpacks", "Drop the zip into .minecraft/shaderpacks."],
        ["Pick it in game", "Video Settings → Shaders → select the pack."],
      ];
    } else {
      steps = [
        ["Download the file", "Use the button on the left."],
        ["Open the folder", "Resource packs go in .minecraft/resourcepacks."],
        ["Select it in game", "Options → Resource Packs → move it to the right."],
      ];
    }
    var stepsEl = document.getElementById("projSteps");
    if (stepsEl) {
      stepsEl.innerHTML = steps.map(function (x) {
        return "<li><b>" + x[0] + "</b>" + x[1] + "</li>";
      }).join("");
    }

    /* details table */
    var table = [
      ["Project", a.name || "—"],
      ["Category", a.category || "—"],
      ["Version", a.version || "—"],
      ["Minecraft", (a.supportedVersions || []).join(", ") || "—"],
      ["Loaders", (a.loaders || []).join(", ") || "—"],
      ["Environment", a.environment || "—"],
      ["Licence", a.licence || "—"],
      ["File size", projBytes(a.fileSize)],
      ["Price", a.coinCost > 0 ? fmtNum(a.coinCost) + " coins" : "Free"],
      ["Uploaded by", a.uploadedBy || "—"],
      ["Added", projDate(a.createdAt)],
      ["Updated", projDate(a.updatedAt || a.createdAt)],
      ["Downloads", fmtNum(a.downloadsCount || 0)],
      ["Views", fmtNum(a.views || 0)],
    ];
    var tEl = document.getElementById("projTable");
    if (tEl) {
      tEl.innerHTML = table.map(function (r) {
        return '<div class="row"><span>' + r[0] + "</span><span>" + r[1] + "</span></div>";
      }).join("");
    }

    /* related */
    var rel = data.related || [];
    var relEl = document.getElementById("projRelated");
    if (relEl) {
      relEl.innerHTML = rel.length ? rel.map(function (x) {
        return '<button class="proj-rel" data-project="' + x._id + '">' +
          '<i class="fas ' + projIconFor(x.category) + '"></i>' +
          '<span><b>' + x.name + '</b><small>v' + (x.version || "1.0.0") + " · " + fmtNum(x.downloadsCount || 0) + " downloads</small></span></button>";
      }).join("") : '<div class="search-empty">No more projects.</div>';
    }

    /* reset to the about tab and the star picker */
    revRating = 0;
    revPaintPick();
    var revMsg = document.getElementById("revMsg");
    if (revMsg) { revMsg.className = "msg"; revMsg.textContent = ""; }
    var revText = document.getElementById("revText");
    if (revText) revText.value = "";
    projTab("about");
    loadProjectReviews(a._id || id);
  } catch (e) {
    if (desc) desc.innerHTML = '<p class="md-p">' + (e.message || "Could not load this project.") + "</p>";
  }
}

function closeProject() {
  var ov = document.getElementById("projOverlay");
  if (!ov) return;
  ov.classList.remove("open");
  ov.setAttribute("aria-hidden", "true");
  document.body.classList.remove("nav-open");
}

function projTab(name) {
  var panes = { about: "projPaneAbout", install: "projPaneInstall", details: "projPaneDetails", reviews: "projPaneReviews" };
  Object.keys(panes).forEach(function (k) {
    var el = document.getElementById(panes[k]);
    if (el) el.hidden = k !== name;
  });
  document.querySelectorAll("[data-projtab]").forEach(function (b) {
    b.classList.toggle("on", b.getAttribute("data-projtab") === name);
  });
}


document.addEventListener("click", function (e) {
  if (e.target.closest && e.target.closest("#projClose")) { closeProject(); return; }

  var tab = e.target.closest && e.target.closest("[data-projtab]");
  if (tab) {
    projTab(tab.getAttribute("data-projtab"));
    if (tab.getAttribute("data-projtab") === "reviews" && projCurrent) loadProjectReviews(projCurrent);
    return;
  }

  var star = e.target.closest && e.target.closest("#revPick button");
  if (star) { revRating = Number(star.getAttribute("data-star")) || 0; revPaintPick(); return; }

  if (e.target.closest && e.target.closest("#revSubmit")) { postReview(); return; }

  var fbRow = e.target.closest && e.target.closest("[data-projfb]");
  if (fbRow) { openProject(fbRow.getAttribute("data-projfb")); return; }

  var fbPageBtn = e.target.closest && e.target.closest("[data-fbpage]");
  if (fbPageBtn && !fbPageBtn.disabled) { loadFeedback(parseInt(fbPageBtn.getAttribute("data-fbpage"), 10)); return; }

  if (e.target.closest && e.target.closest("#fbReadAll")) { markFeedbackRead(); return; }

  /* a card opens the dashboard, but its own buttons keep working */
  var relDl = e.target.closest && e.target.closest("[data-related-download]");
  if (relDl) { purchaseAndDownloadAsset(relDl.getAttribute("data-related-download")); return; }

  var card = e.target.closest && e.target.closest("[data-project]");
  if (card) {
    if (e.target.closest("button.full-width") || e.target.closest("#projDownload")) return;
    openProject(card.getAttribute("data-project"));
    return;
  }
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closeProject();
  if (e.key === "Enter" && e.target && e.target.getAttribute && e.target.getAttribute("data-project")) {
    openProject(e.target.getAttribute("data-project"));
  }
});


/* ============================================================
   PROJECT REVIEWS — rating + written feedback
   ============================================================ */
var revRating = 0;

function revStars(n) {
  var out = "";
  for (var i = 1; i <= 5; i++) out += '<span class="' + (i <= n ? "on" : "") + '">★</span>';
  return out;
}

function revPaintPick() {
  document.querySelectorAll("#revPick button").forEach(function (b) {
    b.classList.toggle("on", Number(b.getAttribute("data-star")) <= revRating);
  });
}

async function loadProjectReviews(id) {
  var list = document.getElementById("revList");
  if (!list) return;
  list.innerHTML = '<div class="search-empty">Loading reviews...</div>';

  try {
    var r = await fetch(API + "/api/assets/" + encodeURIComponent(id) + "/reviews");
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");

    var avg = Math.round((d.avg || 0) * 10) / 10;
    var count = d.count || 0;

    var big = document.getElementById("revAvg");
    if (big) big.textContent = avg.toFixed(1);
    var stars = document.getElementById("revAvgStars");
    if (stars) stars.innerHTML = revStars(Math.round(avg));
    var cnt = document.getElementById("revCount");
    if (cnt) cnt.textContent = count + (count === 1 ? " review" : " reviews");
    var tabCount = document.getElementById("projRevCount");
    if (tabCount) tabCount.textContent = count;

    var rows = d.reviews || [];
    list.innerHTML = rows.length ? rows.map(function (x) {
      return '<div class="rev-item">' +
        '<div class="rev-face">' + String(x.username || "?").charAt(0).toUpperCase() + '</div>' +
        '<div class="rev-body"><div class="rev-top"><b>' + (x.username || "player") + '</b>' +
        '<span class="stars">' + revStars(x.rating) + '</span>' +
        '<time>' + new Date(x.updatedAt || x.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) + '</time></div>' +
        (x.text ? '<p>' + x.text + '</p>' : '<p style="color:var(--ink-3)">Rating only, no written feedback.</p>') +
        '</div></div>';
    }).join("") : '<div class="search-empty">No reviews yet. Be the first.</div>';
  } catch (e) {
    list.innerHTML = '<div class="search-empty">Could not load reviews.</div>';
  }
}

async function postReview() {
  var token = getToken();
  var msg = document.getElementById("revMsg");
  if (!token) { if (msg) { msg.className = "msg error"; msg.textContent = "Sign in to rate this project."; } return; }
  if (!projCurrent) return;
  if (!revRating) { if (msg) { msg.className = "msg error"; msg.textContent = "Pick a rating from 1 to 5 stars."; } return; }

  var text = (document.getElementById("revText") || {}).value || "";
  var btn = document.getElementById("revSubmit");
  if (btn) btn.disabled = true;

  try {
    var r = await fetch(API + "/api/assets/" + encodeURIComponent(projCurrent) + "/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ rating: revRating, text: text }),
    });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    if (msg) { msg.className = "msg success"; msg.textContent = "Thanks — your feedback is in."; }
    roleToast("Feedback posted");
    loadProjectReviews(projCurrent);
  } catch (e) {
    if (msg) { msg.className = "msg error"; msg.textContent = e.message || "Could not post feedback."; }
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ============================================================
   ADMIN FEEDBACK MAILBOX
   ============================================================ */
var fbPage = 1;

async function loadFeedback(page, q) {
  var list = document.getElementById("fbList");
  var pager = document.getElementById("fbPager");
  var countEl = document.getElementById("fbCount");
  var token = getToken();
  if (!list || !token) return;

  fbPage = Math.max(1, page || 1);
  var query = q === undefined ? ((document.getElementById("fbSearch") || {}).value || "") : q;
  list.innerHTML = '<div class="search-empty">Loading feedback...</div>';

  try {
    var r = await fetch(API + "/admin/feedback?page=" + fbPage + "&q=" + encodeURIComponent(query), {
      headers: { Authorization: "Bearer " + token },
    });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");

    if (countEl) {
      countEl.innerHTML = fmtNum(d.total || 0) + " total · " + fmtNum(d.unread || 0) + " unread";
    }
    var badge = document.getElementById("fbNavBadge");
    if (badge) { badge.hidden = !d.unread; badge.textContent = d.unread > 9 ? "9+" : String(d.unread || 0); }

    var items = d.items || [];
    list.innerHTML = items.length ? items.map(function (x) {
      return '<button class="fb-row ' + (x.seen ? "seen" : "unread") + '" data-projfb="' + x.assetId + '">' +
        '<span class="fb-dot"></span>' +
        '<span class="fb-main"><span class="fb-subject"><b>' + (x.username || "player") + '</b>' +
        '<span class="stars">' + revStars(x.rating) + '</span>' +
        '<em>' + (x.project || "project") + '</em></span>' +
        (x.text ? '<p>' + x.text + '</p>' : '<p style="color:var(--ink-3)">Rating only.</p>') +
        '<time>' + new Date(x.at).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) + '</time></span></button>';
    }).join("") : '<div class="search-empty">No feedback yet.</div>';

    if (pager) {
      var btns = [];
      btns.push('<button data-fbpage="' + Math.max(1, fbPage - 1) + '"' + (fbPage <= 1 ? " disabled" : "") + '><i class="fas fa-chevron-left"></i></button>');
      btns.push('<span class="pl-page-info">page ' + fbPage + " / " + (d.pages || 1) + '</span>');
      btns.push('<button data-fbpage="' + Math.min(d.pages || 1, fbPage + 1) + '"' + (fbPage >= (d.pages || 1) ? " disabled" : "") + '><i class="fas fa-chevron-right"></i></button>');
      pager.innerHTML = btns.join("");
    }
  } catch (e) {
    list.innerHTML = '<div class="search-empty">Could not load feedback (admin login needed).</div>';
  }
}

async function markFeedbackRead() {
  var token = getToken();
  if (!token) return;
  try {
    await fetch(API + "/admin/feedback/read", { method: "POST", headers: { Authorization: "Bearer " + token } });
    loadFeedback(fbPage);
  } catch (e) {}
}


/* ============================================================
   SECURITY GATE — hidden door to the admin credentials
   Triggers: triple-click the build stamp, Ctrl+Shift+A, or ?gate=1
   ============================================================ */
function openGate() {
  var m = document.getElementById("gateModal");
  if (!m) return;

  /* an admin who is already signed in only needs the code */
  var creds = document.getElementById("gateCreds");
  var intro = document.getElementById("gateIntro");
  var signedIn = isAdminNow();
  if (creds) creds.hidden = signedIn;
  if (intro) intro.textContent = signedIn
    ? "Enter the security code to open the admin panel."
    : "Enter the security code and your admin login. All three are checked together.";

  m.classList.add("active");
  setTimeout(function () {
    ["gateCode", "gateUser", "gatePass"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = "";
    });
    var input = document.getElementById("gateCode");
    if (input) input.focus();
    var msg = document.getElementById("gateMsg");
    if (msg) { msg.className = "msg"; msg.textContent = ""; }
  }, 60);
}
window.openGate = openGate;

function closeGate() {
  var m = document.getElementById("gateModal");
  if (m) m.classList.remove("active");
}
window.closeGate = closeGate;

async function submitGate() {
  var codeEl = document.getElementById("gateCode");
  var userEl = document.getElementById("gateUser");
  var passEl = document.getElementById("gatePass");
  var msg = document.getElementById("gateMsg");
  var btn = document.getElementById("gateSubmit");

  var code = codeEl ? codeEl.value.trim() : "";
  var user = userEl ? userEl.value.trim() : "";
  var pass = passEl ? passEl.value.trim() : "";

  var alreadyAdmin = isAdminNow();

  if (!code) { if (msg) { msg.className = "msg error"; msg.textContent = "Enter the security code."; } return; }
  if (!alreadyAdmin && (!user || !pass)) { if (msg) { msg.className = "msg error"; msg.textContent = "Enter the admin username and password."; } return; }

  if (btn) btn.disabled = true;
  if (msg) { msg.className = "msg"; msg.textContent = "Checking..."; }

  try {
    /* 1) the security code */
    var gr = await fetch(API + "/api/gate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code }),
    });
    var gd = await gr.json();
    if (!gr.ok) throw new Error(gd.error || "Wrong security code.");

    if (alreadyAdmin) {
      markAdminUnlocked();
      if (msg) { msg.className = "msg success"; msg.textContent = "Admin unlocked."; }
      setTimeout(async function () {
        closeGate();
        try { await loadDashboard(); } catch (e) {}
        showSection("admin-dashboard");
      }, 500);
      return;
    }

    /* 2) the admin login itself */
    if (msg) { msg.className = "msg"; msg.textContent = "Code accepted. Signing in..."; }
    var lr = await fetch(API + "/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: user, password: pass }),
    });
    var ld = await lr.json();
    if (!lr.ok) throw new Error(ld.error || "Admin login failed.");

    localStorage.setItem("token", ld.token);
    if (ld.user) { localStorage.setItem("userInfo", JSON.stringify(ld.user)); currentUser = ld.user; }
    markAdminUnlocked();

    if (msg) { msg.className = "msg success"; msg.textContent = "Admin mode on. Opening the panel..."; }
    roleToast("Admin mode on");

    setTimeout(async function () {
      closeGate();
      var adminModal = document.getElementById("adminLoginModal");
      if (adminModal) adminModal.classList.remove("active");
      /* wait for the dashboard to apply the role, then land on the admin panel */
      try { await loadDashboard(); } catch (e) {}
      showSection("admin-dashboard");
    }, 700);
  } catch (e) {
    if (msg) { msg.className = "msg error"; msg.textContent = e.message || "Could not unlock."; }
  } finally {
    if (btn) btn.disabled = false;
  }
}

(function wireGate() {
  /* keyboard: Ctrl+Shift+A */
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey && e.shiftKey && String(e.key).toLowerCase() === "a") {
      e.preventDefault();
      openGate();
    }
    if (e.key === "Enter" && document.activeElement &&
        ["gateCode", "gateUser", "gatePass"].indexOf(document.activeElement.id) !== -1) {
      submitGate();
    }
    if (e.key === "Enter" && document.activeElement && document.activeElement.id === "gateInlineCode") {
      unlockInline();
    }
  });

  /* triple click on the footer build stamp */
  var stamp = document.querySelector(".build-stamp");
  if (stamp) {
    var clicks = 0, timer = null;
    stamp.addEventListener("click", function () {
      clicks++;
      clearTimeout(timer);
      timer = setTimeout(function () { clicks = 0; }, 700);
      if (clicks >= 3) { clicks = 0; openGate(); }
    });
  }

  /* ?gate=1 in the URL */
  try { if (/[?&]gate=1/.test(location.search)) setTimeout(openGate, 600); } catch (e) {}

  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("#gateSubmit")) { submitGate(); return; }
    if (e.target.closest && e.target.closest("#gateInlineBtn")) { unlockInline(); return; }
  });
})();


async function unlockInline() {
  var codeEl = document.getElementById("gateInlineCode");
  var msg = document.getElementById("gateInlineMsg");
  var btn = document.getElementById("gateInlineBtn");
  var code = codeEl ? codeEl.value.trim() : "";

  if (!code) { if (msg) { msg.className = "msg error"; msg.textContent = "Enter the security code."; } return; }
  if (btn) btn.disabled = true;
  if (msg) { msg.className = "msg"; msg.textContent = "Checking..."; }

  try {
    /* a login is waiting: the code goes to /login so the server verifies it */
    if (pendingLogin) {
      var lr = await fetch(API + "/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: pendingLogin.username,
          password: pendingLogin.password,
          securityCode: code,
        }),
      });
      var ld = await lr.json();

      if (ld && ld.codeRequired) throw new Error(ld.error || "Invalid security code.");

      if (!lr.ok) throw new Error(ld.error || "Could not sign in.");

      localStorage.setItem("token", ld.token);
      if (ld.user) { localStorage.setItem("userInfo", JSON.stringify(ld.user)); currentUser = ld.user; }
      pendingLogin = null;
      markAdminUnlocked();

      if (msg) { msg.className = "msg success"; msg.textContent = "Signed in."; }
      roleToast("Admin mode on");

      setTimeout(async function () {
        var g = document.getElementById("gateInline");
        if (g) g.hidden = true;
        try { await loadDashboard(); } catch (e) {}
        showSection("admin-dashboard");
      }, 500);
      return;
    }

    var r = await fetch(API + "/api/gate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code }),
    });

    /* the gate route only exists after the server restart. Until then the
       admin role is enough, so the owner is never locked out of their own site */
    if (r.status === 404) {
      markAdminUnlocked();
      if (msg) { msg.className = "msg success"; msg.textContent = "Gate not on the server yet — opening the admin panel by role."; }
      roleToast("Admin mode on");
      setTimeout(async function () {
        var gi = document.getElementById("gateInline");
        if (gi) gi.hidden = true;
        try { await loadDashboard(); } catch (e) {}
        showSection("admin-dashboard");
      }, 500);
      return;
    }

    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "Wrong security code.");

    markAdminUnlocked();
    if (msg) { msg.className = "msg success"; msg.textContent = "Admin unlocked."; }
    roleToast("Admin mode on");

    setTimeout(async function () {
      var gi = document.getElementById("gateInline");
      if (gi) gi.hidden = true;
      try { await loadDashboard(); } catch (e) {}
      showSection("admin-dashboard");
    }, 500);
  } catch (e) {
    if (msg) { msg.className = "msg error"; msg.textContent = e.message || "Wrong security code."; }
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.unlockInline = unlockInline;


document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-booklogin]");
  if (!b) return;
  var mode = b.getAttribute("data-booklogin");
  showSection("authView");
  setTimeout(function () {
    var id = mode === "register" ? "regUsername" : "loginUsername";
    var el = document.getElementById(id);
    if (el) { el.focus(); el.scrollIntoView({ behavior: "smooth", block: "center" }); }
  }, 260);
});



/* ============================================================
   DAILY QUESTS
   ============================================================ */
async function loadQuests() {
  var box = document.getElementById("questList");
  var token = getToken();
  if (!box) return;
  if (!token) { box.innerHTML = '<div class="search-empty">Sign in to see today\'s quests.</div>'; return; }

  try {
    var r = await fetch(API + "/api/quests", { headers: { Authorization: "Bearer " + token } });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    var list = d.quests || [];

    box.innerHTML = list.map(function (q) {
      var pct = Math.round((q.progress / q.goal) * 100);
      var btn = q.claimed
        ? '<span class="quest-done"><i class="fas fa-check"></i> Claimed</span>'
        : q.done
          ? '<button class="quest-claim" data-quest="' + q.id + '">Claim ' + q.coins + ' <i class="fas fa-coins"></i></button>'
          : '<span class="quest-progress">' + q.progress + " / " + q.goal + "</span>";
      return '<div class="quest-row' + (q.claimed ? " claimed" : "") + '">' +
        '<div class="quest-icon"><i class="fas ' + q.icon + '"></i></div>' +
        '<div class="quest-body"><b>' + q.title + '</b>' +
        '<div class="quest-bar"><span style="width:' + pct + '%"></span></div></div>' + btn + '</div>';
    }).join("") || '<div class="search-empty">No quests today.</div>';
  } catch (e) {
    box.innerHTML = '<div class="search-empty">Could not load quests.</div>';
  }
}

async function claimQuest(id) {
  var token = getToken();
  if (!token) return;
  try {
    var r = await fetch(API + "/api/quests/" + encodeURIComponent(id) + "/claim", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
    });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    roleToast("+" + d.coins + " coins");
    var c = document.getElementById("dashCoins");
    if (c && d.balance != null) c.textContent = fmtNum(d.balance);
    loadQuests();
  } catch (e) {
    roleToast(e.message || "Could not claim.");
  }
}

/* ============================================================
   REPORTS
   ============================================================ */
var reportTarget = null;

function openReport(type, id, name) {
  reportTarget = { type: type, id: id || "", name: name || "" };
  var m = document.getElementById("reportModal");
  if (!m) return;
  var t = document.getElementById("reportTarget");
  if (t) t.textContent = "Reporting: " + (name || id || "this item");
  var msg = document.getElementById("reportMsg");
  if (msg) { msg.className = "msg"; msg.textContent = ""; }
  m.classList.add("active");
}
function closeReport() {
  var m = document.getElementById("reportModal");
  if (m) m.classList.remove("active");
}
window.closeReport = closeReport;

async function submitReport() {
  var token = getToken();
  var msg = document.getElementById("reportMsg");
  if (!token) { if (msg) { msg.className = "msg error"; msg.textContent = "Sign in to report."; } return; }
  if (!reportTarget) return;

  var reason = (document.getElementById("reportReason") || {}).value || "Other";
  var details = (document.getElementById("reportDetails") || {}).value || "";

  try {
    var r = await fetch(API + "/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ targetType: reportTarget.type, targetId: reportTarget.id, targetName: reportTarget.name, reason: reason, details: details }),
    });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    if (msg) { msg.className = "msg success"; msg.textContent = "Thanks — the team will look at it."; }
    setTimeout(closeReport, 900);
  } catch (e) {
    if (msg) { msg.className = "msg error"; msg.textContent = e.message || "Could not send."; }
  }
}

/* ============================================================
   ADMIN: player reports
   ============================================================ */
async function loadReports() {
  var box = document.getElementById("repList");
  var token = getToken();
  if (!box || !token) return;
  try {
    var r = await fetch(API + "/admin/reports", { headers: { Authorization: "Bearer " + token } });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");
    var rows = d.items || [];
    box.innerHTML = rows.length ? rows.map(function (x) {
      return '<div class="fb-row unread" data-rep="' + x.id + '">' +
        '<span class="fb-dot"></span>' +
        '<span class="fb-main"><span class="fb-subject"><b>' + (x.reporter || "player") + '</b>' +
        '<em>' + (x.reason || "report") + '</em><em>' + (x.targetName || x.targetType) + '</em></span>' +
        (x.details ? '<p>' + x.details + '</p>' : "") +
        '<time>' + new Date(x.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + '</time></span>' +
        '<button class="quest-claim" data-resolve="' + x.id + '">Resolve</button></div>';
    }).join("") : '<div class="search-empty">No open reports.</div>';
  } catch (e) {
    box.innerHTML = '<div class="search-empty">Could not load reports.</div>';
  }
}

async function resolveReport(id) {
  var token = getToken();
  if (!token) return;
  try {
    await fetch(API + "/admin/reports/" + encodeURIComponent(id) + "/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ status: "resolved" }),
    });
    loadReports();
  } catch (e) {}
}

/* ============================================================
   PWA
   ============================================================ */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").catch(function () {});
  });
}

var deferredPrompt = null;
window.addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  deferredPrompt = e;
  var btn = document.getElementById("installApp");
  if (btn) btn.hidden = false;
});


document.addEventListener("click", async function (e) {
  var adc = e.target.closest && e.target.closest("[data-adclose]");
  if (adc) {
    var card = adc.closest(".ad-card, .ad-shop");
    var grid = adc.closest('[id$="Container"]');
    if (grid) adDismissedGrids.add(grid);
    dismissAd(adc.getAttribute("data-adclose"), card);
    return;
  }

  var q = e.target.closest && e.target.closest("[data-quest]");
  if (q) { claimQuest(q.getAttribute("data-quest")); return; }

  if (e.target.closest && e.target.closest("#projReport")) {
    openReport("asset", projCurrent || "", (document.getElementById("projName") || {}).textContent || "");
    return;
  }
  if (e.target.closest && e.target.closest("#reportSubmit")) { submitReport(); return; }

  var res = e.target.closest && e.target.closest("[data-resolve]");
  if (res) { resolveReport(res.getAttribute("data-resolve")); return; }

  if (e.target.closest && e.target.closest("#installApp")) {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt = null;
    e.target.closest("#installApp").hidden = true;
    return;
  }
});


document.addEventListener("click", function (e) {
  var fr = e.target.closest && e.target.closest("[data-frame]");
  if (fr) {
    document.querySelectorAll("[data-frame]").forEach(function (b) { b.classList.remove("on"); });
    fr.classList.add("on");
    return;
  }
  var th = e.target.closest && e.target.closest("[data-theme]");
  if (th) {
    document.querySelectorAll("[data-theme]").forEach(function (b) { b.classList.remove("on"); });
    th.classList.add("on");
    return;
  }
  var lk = e.target.closest && e.target.closest("[data-look]");
  if (lk) { lk.classList.toggle("on"); return; }
});


/* project artwork: the uploaded icon/preview, else the category glyph */
function assetArt(a, iconClass) {
  var src = a && (a.iconUrl || a.previewUrl);
  if (src) {
    return '<div class="shop-item-image has-art"><img alt="" src="' + src +
      '" loading="lazy" onerror="this.parentNode.classList.remove(\'has-art\');this.remove();"></div>';
  }
  return '<div class="shop-item-image"><i class="fas ' + iconClass + '"></i></div>';
}


/* ============================================================
   DAILY ACTIVITY — who came online, and the day by day numbers
   ============================================================ */
async function loadActivity(days) {
  var token = getToken();
  var chart = document.getElementById("actChart");
  var todayBox = document.getElementById("actToday");
  var signupBox = document.getElementById("actSignups");
  if (!chart || !token) return;

  try {
    var r = await fetch(API + "/admin/activity?days=" + (days || 7), { headers: { Authorization: "Bearer " + token } });
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");

    var reach = d.reach || {};
    var totals = d.totals || {};
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = fmtNum(v || 0); };
    set("kVisitors", reach.visitors);
    set("kVisits", reach.visits);
    set("kSignups", reach.newUsers);
    set("kOnline", totals.onlineNow);

    /* bar chart: one column per day in range */
    var daily = d.daily || [];
    var max = 1;
    daily.forEach(function (x) { max = Math.max(max, x.visits || 0); });
    chart.innerHTML = daily.length ? daily.map(function (x) {
      var h = Math.max(6, Math.round(((x.visits || 0) / max) * 100));
      return '<div class="act-bar" title="' + x.day + ' · ' + fmtNum(x.visits || 0) + ' visits">' +
        '<span style="height:' + h + '%"></span>' +
        '<em>' + x.day.slice(8) + '</em>' +
        '<small>' + fmtNum(x.players || 0) + 'p</small></div>';
    }).join("") : '<div class="search-empty">No visits recorded yet.</div>';

    /* today's visitors */
    var rows = d.today || [];
    todayBox.innerHTML = rows.length ? rows.map(function (u) {
      var initial = String(u.username).charAt(0).toUpperCase();
      var face = '<b>' + initial + '</b>' + (u.headUrl ? '<img alt="" src="' + u.headUrl + '" onerror="this.remove()">' : '');
      return '<div class="act-person">' +
        '<span class="act-face' + (u.online ? " on" : "") + '">' + face + '</span>' +
        '<span class="act-name">' + (u.guest ? "Guest" : u.username) + '</span>' +
        '<span class="act-meta">' + fmtNum(u.visits || 1) + '× · ' + (u.source || "web") + '</span>' +
        '<time>' + new Date(u.lastSeen).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) + '</time></div>';
    }).join("") : '<div class="search-empty">Nobody yet today.</div>';

    /* new accounts in the range */
    var su = d.signups || [];
    var cnt = document.getElementById("actSignupCount");
    if (cnt) cnt.textContent = su.length ? "(" + su.length + ")" : "";
    signupBox.innerHTML = su.length ? su.map(function (u) {
      var initial = String(u.username).charAt(0).toUpperCase();
      var face = '<b>' + initial + '</b>' + (u.headUrl ? '<img alt="" src="' + u.headUrl + '" onerror="this.remove()">' : '');
      var when = new Date(u.createdAt);
      return '<div class="act-person">' +
        '<span class="act-face">' + face + '</span>' +
        '<span class="act-name">' + u.username + '</span>' +
        '<span class="act-meta">' + (u.role === "user" ? "member" : u.role) + '</span>' +
        '<time>' + when.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + '</time></div>';
    }).join("") : '<div class="search-empty">No new accounts in this range.</div>';
  } catch (e) {
    if (chart) chart.innerHTML = '<div class="search-empty">Could not load activity.</div>';
  }
}


/* record the visit for today's analytics (guests count too) */
(function pingVisit() {
  try {
    var token = getToken();
    fetch(API + "/api/visit", {
      method: "POST",
      headers: token ? { "Content-Type": "application/json", Authorization: "Bearer " + token } : { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "web" }),
    }).catch(function () {});
  } catch (e) {}
})();


/* ============================================================
   ONLINE PLAYERS — in game, in launcher, or on the site
   ============================================================ */
var onlineTimer = null;

function onlineBadge(state) {
  if (state === "game") return '<span class="on-badge on-game"><i class="fas fa-gamepad"></i> In game</span>';
  if (state === "launcher") return '<span class="on-badge on-launcher"><i class="fas fa-rocket"></i> Launcher</span>';
  return '<span class="on-badge on-web"><i class="fas fa-globe"></i> Website</span>';
}

async function loadOnline() {
  var grid = document.getElementById("onlineGrid");
  var sum = document.getElementById("onlineSum");
  var badge = document.getElementById("onlineBadge");
  if (!grid) return;

  try {
    var r = await fetch(API + "/api/online");
    var d = await r.json();
    if (!r.ok) throw new Error(d.error || "failed");

    var list = d.players || [];
    if (badge) { badge.hidden = !list.length; badge.textContent = list.length > 9 ? "9+" : String(list.length); }
    if (sum) {
      sum.innerHTML = '<b>' + fmtNum(d.total || 0) + '</b> online · <b>' + fmtNum(d.inGame || 0) + '</b> playing right now';
    }

    grid.innerHTML = list.length ? list.map(function (u) {
      var face = u.headUrl
        ? '<img alt="" src="' + u.headUrl + '" onerror="this.remove()">'
        : '<b>' + String(u.username).charAt(0).toUpperCase() + '</b>';
      return '<button class="online-card state-' + u.state + '" data-player="' + u.username + '">' +
        '<span class="online-face">' + face + '</span>' +
        '<span class="online-name">' + (u.displayName || u.username) + '</span>' +
        onlineBadge(u.state) +
        (u.server ? '<span class="online-server">' + u.server + '</span>' : "") +
        '</button>';
    }).join("") : '<div class="search-empty">Nobody is online right now.</div>';
  } catch (e) {
    grid.innerHTML = '<div class="search-empty">Could not load the online list.</div>';
  }
}

function startOnlineRefresh() {
  clearInterval(onlineTimer);
  onlineTimer = setInterval(function () {
    var sec = document.getElementById("online");
    if (sec && sec.classList.contains("active")) loadOnline();
  }, 30000);
}


/* ============================================================
   ADS — one labelled slot per view, never a popup
   ============================================================ */
var adsCache = null;

function adDismissed(id) {
  try { return localStorage.getItem("adDismissed:" + id) === "1"; } catch (e) { return false; }
}
function dismissAd(id, el) {
  try { localStorage.setItem("adDismissed:" + id, "1"); } catch (e) {}
  if (el && el.parentNode) el.parentNode.removeChild(el);
}


/* run the <script> tags inside an injected snippet (innerHTML does not execute) */
function runSnippets(scope) {
  if (!scope) return;
  scope.querySelectorAll("script").forEach(function (old) {
    var s = document.createElement("script");
    for (var i = 0; i < old.attributes.length; i++) {
      s.setAttribute(old.attributes[i].name, old.attributes[i].value);
    }
    s.text = old.textContent || "";
    old.parentNode.replaceChild(s, old);
  });
}

/* one labelled Monetag slot: same footprint as the house card */
function monetagCard(snippet, extraClass) {
  if (!snippet) return "";
  return '<div class="ad-card ad-card--network monetag-slot ' + (extraClass || "") + '">' +
    '<span class="ad-tag">Ad</span>' +
    '<div class="monetag-holder" data-snippet="' + encodeURIComponent(snippet) + '"></div>' +
    '</div>';
}

function mountMonetag(box) {
  if (!box) return;
  box.querySelectorAll(".monetag-holder").forEach(function (h) {
    if (h.dataset.mounted === "1") return;
    h.dataset.mounted = "1";
    var snippet = decodeURIComponent(h.dataset.snippet || "");
    h.innerHTML = snippet;
    runSnippets(h);
  });
}


/* ============================================================
   MONETAG CLICK GATE — the popunder zone is loaded only after a
   real click, never on page load, and never from a control the
   player actually needs.
   ============================================================ */
var adClickState = { count: 0, shown: 0, last: 0, armed: false };

function adClickAllowed(target) {
  if (!target || !target.closest) return false;
  /* controls the player needs stay clickable without any ad */
  return !target.closest(".sidebar, .nav-item, form, input, textarea, select, label, button, a[download], " +
    ".modal-overlay, .ad-card, .ad-shop, .deeplink-btn, .act-card, [data-no-ad], .quest-claim, .download-btn");
}

function setupOnclick(data) {
  /* the click-triggered popunder is switched off for good */
  if (window.CLICK_AD_ENABLED !== true) return;
  if (!data || !data.monetag || !data.monetag.onclick) return;
  if (adClickState.armed) return;
  if (!adsAllowedForMe()) return;
  adClickState.armed = true;

  document.addEventListener("click", function (e) {
    if (!e.isTrusted) return;                 /* synthetic clicks never count */
    if (!adClickAllowed(e.target)) return;
    adClickState.count++;
    if (adClickState.count % 10 !== 0) return; /* every tenth real click */
    if (adClickState.shown >= 3) return;       /* max three per page load */
    if (Date.now() - adClickState.last < 30000) return; /* 30s cooldown */
    adClickState.shown++;
    adClickState.last = Date.now();
    var box = document.createElement("div");
    box.className = "monetag-onclick";
    box.style.display = "none";
    box.innerHTML = data.monetag.onclick;
    document.body.appendChild(box);
    runSnippets(box);
  }, true);
}

/* the in-page push waits a little, so it never lands on a fresh visitor */
function scheduleInpage(data) {
  if (!data || !data.monetag || !data.monetag.inpage) return;
  if (!adsAllowedForMe()) return;
  if (window.__inpageScheduled) return;
  window.__inpageScheduled = true;
  setTimeout(function () {
    var box = document.createElement("div");
    box.className = "monetag-inpage";
    box.innerHTML = data.monetag.inpage;
    document.body.appendChild(box);
    runSnippets(box);
  }, 18000);
}

/* the vignette shows at most once a day, after the visitor has read something */
function maybeVignette(data) {
  if (!data || !data.enabled || !data.monetag || !data.monetag.vignette) return;
  if (!adsAllowedForMe()) return;
  try {
    var last = Number(localStorage.getItem("monetagVignetteAt") || 0);
    if (Date.now() - last < 24 * 60 * 60 * 1000) return;
  } catch (e) {}
  setTimeout(function () {
    if (document.querySelector(".monetag-vignette")) return;
    var box = document.createElement("div");
    box.className = "monetag-vignette";
    box.innerHTML = data.monetag.vignette;
    document.body.appendChild(box);
    runSnippets(box);
    try { localStorage.setItem("monetagVignetteAt", String(Date.now())); } catch (e) {}
  }, 25000);
}

async function loadAds() {
  if (adsCache) return adsCache;
  try {
    var r = await fetch(API + "/api/ads");
    adsCache = await r.json();
  } catch (e) {
    adsCache = { enabled: false, house: [] };
  }
  return adsCache;
}

function adCardHtml(ad, compact) {
  return '<div class="ad-card' + (compact ? " ad-card--compact" : "") + '" data-ad="' + ad.id + '">' +
    '<span class="ad-tag">Ad</span>' +
    '<div class="ad-icon"><i class="fas ' + (ad.icon || "fa-bullhorn") + '"></i></div>' +
    '<div class="ad-body">' +
    '<span class="ad-kicker">' + (ad.kicker || "Sponsored") + '</span>' +
    '<b>' + ad.title + '</b>' +
    '<p>' + ad.text + '</p>' +
    '</div>' +
    '<div class="ad-actions">' +
    '<a class="ad-cta" href="' + ad.url + '"' + (ad.url.indexOf("http") === 0 ? ' target="_blank" rel="noopener noreferrer sponsored"' : "") + '>' + ad.cta + '</a>' +
    '<button class="ad-close" data-adclose="' + ad.id + '" aria-label="Dismiss ad"><i class="fas fa-xmark"></i></button>' +
    '</div></div>';
}

/* one slot on the landing page, after the stats strip */

/* ads are hidden for admins, unless they add ?ads=1 to preview them */
function adsAllowedForMe() {
  if (/[?&]ads=1/.test(location.search)) return true;
  var me = currentUserInfo();
  return !(me.role === "admin" || me.role === "superadmin");
}


/* with ?ads=1 an admin also sees a small status line: which slots loaded,
   or why nothing can load (e.g. ADS_OFF=1 on the server) */
function adsDebugBadge(data) {
  if (!/[?&]ads=1/.test(location.search)) return;
  var el = document.getElementById("adsDebugBadge");
  if (!el) {
    el = document.createElement("div");
    el.id = "adsDebugBadge";
    el.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:9999;padding:8px 12px;border-radius:10px;" +
      "background:rgba(20,6,60,.9);color:#fff;font:600 11px/1.5 system-ui,sans-serif;max-width:340px";
    document.body.appendChild(el);
  }
  if (!data || !data.enabled) {
    el.textContent = "Ads OFF: server returned enabled=false (check ADS_OFF env on Render)";
    return;
  }
  var m = data.monetag || {};
  var parts = [];
  if (m.banner) parts.push("banner");
  if (m.inpage) parts.push("inpage");
  if (m.vignette) parts.push("vignette");
  if (m.onclick) parts.push("onclick");
  el.textContent = "Ads ON — Monetag: " + (parts.join(", ") || "none") +
    " · AdSense: " + (data.adsenseClient ? "set" : "no") +
    " · house: " + ((data.house || []).length) +
    " · after 10 clicks / 18s / 25s";
  console.log("[ads]", data);
}


/* Monetag Direct Link: a labelled button, never disguised as content */
function smartlinkCard(url, extraClass) {
  if (!url) return "";
  return '<div class="ad-card smartlink-card ' + (extraClass || "") + '">' +
    '<span class="ad-tag">Sponsored</span>' +
    '<div class="ad-icon"><i class="fas fa-gift"></i></div>' +
    '<div class="ad-body">' +
    '<span class="ad-kicker">Partner offer</span>' +
    '<b>Free Minecraft goodies</b>' +
    '<p>Opens a partner page in a new tab. You can close it any time.</p>' +
    '</div>' +
    '<div class="ad-actions">' +
    '<a class="ad-cta" href="' + url + '" target="_blank" rel="sponsored noopener noreferrer">Open offer</a>' +
    '</div></div>';
}

/* the Earn page gets one more labelled offer under the reward card */
async function renderEarnOffer() {
  var box = document.getElementById("earnOffer");
  if (!box) return;
  var data = await loadAds();
  if (!data || !data.enabled) return;
  if (!adsAllowedForMe()) return;
  var url = data.monetag && data.monetag.smartlink;
  if (!url) return;
  box.innerHTML = smartlinkCard(url);
  box.hidden = false;
}

async function renderLandingAd() {
  var box = document.getElementById("adLanding");
  if (!box) return;
  var data = await loadAds();
  adsDebugBadge(data);
  if (!data.enabled) return;

  if (!adsAllowedForMe()) return;

  /* Monetag banner first, then AdSense, then our own promos */
  setupOnclick(data);
  scheduleInpage(data);
  maybeVignette(data);

  if (data.monetag && data.monetag.banner) {
    box.innerHTML = monetagCard(data.monetag.banner);
    box.hidden = false;
    mountMonetag(box);
    return;
  }

  if (data.monetag && data.monetag.smartlink) {
    box.innerHTML = smartlinkCard(data.monetag.smartlink);
    box.hidden = false;
    return;
  }

  if (data.adsenseClient) {
    box.innerHTML = adsenseUnit(data);
    box.hidden = false;
    pushAdsense();
    return;
  }

  var ad = (data.house || []).find(function (a) { return !adDismissed(a.id); });
  if (!ad) return;

  box.innerHTML = adCardHtml(ad, false);
  box.hidden = false;
}

/* a sponsored card inside the store grid, max two, every eighth tile */
/* the ad we would show at this position, skipping dismissed ones */
function pickAd(data, index) {
  var ads = ((data && data.house) || []).filter(function (a) { return !adDismissed(a.id); });
  if (!ads.length) return null;
  return ads[index % ads.length];
}

function adGridCard(ad) {
  if (!ad) return "";
  return '<div class="shop-item ad-shop" data-ad="' + ad.id + '">' +
    '<span class="ad-tag">Sponsored</span>' +
    '<div class="shop-item-image has-art" style="display:grid;place-items:center;background:linear-gradient(135deg,#f5f0ff,#eef7fb)"><i class="fas ' + (ad.icon || "fa-bullhorn") + '" style="font-size:34px;color:#6d28d9"></i></div>' +
    '<h4 style="font-family:\'Outfit\',sans-serif;font-size:15px;font-weight:800;margin:0 0 4px">' + ad.title + '</h4>' +
    '<div style="font-size:11.5px;color:var(--ink-3);font-weight:800;margin-bottom:8px">' + (ad.kicker || "Sponsored") + '</div>' +
    '<p style="font-size:12.5px;color:var(--ink-2);margin:0 0 10px">' + ad.text + '</p>' +
    '<a class="full-width ad-cta" style="display:block;text-align:center" href="' + ad.url + '"' + (ad.url.indexOf("http") === 0 ? ' target="_blank" rel="noopener noreferrer sponsored"' : "") + '>' + ad.cta + '</a>' +
    '<button class="ad-close ad-close--grid" data-adclose="' + ad.id + '" aria-label="Dismiss ad"><i class="fas fa-xmark"></i></button>' +
    '</div>';
}


var adDismissedGrids = new WeakSet();

/* put at most two sponsored tiles into a store grid, after the 8th and 16th */
function injectGridAds(container, data) {
  if (!container || !data || !data.enabled) return;
  if (adDismissedGrids.has(container)) return;

  /* Monetag in-page slot when configured */
  if (data.monetag && data.monetag.inpage) {
    if (container.querySelector(":scope > .ad-shop")) return;
    var itemsM = Array.prototype.slice.call(container.querySelectorAll(":scope > .shop-item:not(.ad-shop)"));
    if (itemsM.length < 8) return;
    var holderM = document.createElement("div");
    holderM.innerHTML = '<div class="shop-item ad-shop" data-ad="monetag">' +
      '<span class="ad-tag">Sponsored</span>' + monetagCard(data.monetag.inpage, "ad-card--inGrid") + '</div>';
    var nodeM = holderM.firstElementChild;
    itemsM[7].parentNode.insertBefore(nodeM, itemsM[7].nextSibling);
    mountMonetag(nodeM);
    return;
  }

  /* with a network configured the grid gets one unit instead of house tiles */
  if (data.adsenseClient) {
    if (container.querySelector(":scope > .ad-shop")) return;
    var itemsN = Array.prototype.slice.call(container.querySelectorAll(":scope > .shop-item:not(.ad-shop)"));
    if (itemsN.length < 8) return;
    var holder = document.createElement("div");
    holder.innerHTML = '<div class="shop-item ad-shop ad-shop--network" data-ad="adsense">' +
      '<span class="ad-tag">Sponsored</span>' +
      adsenseUnit(data, "ad-card--inGrid") + '</div>';
    var nodeN = holder.firstElementChild;
    itemsN[7].parentNode.insertBefore(nodeN, itemsN[7].nextSibling);
    pushAdsense();
    return;
  }
  var me = currentUserInfo();
  if (me.role === "admin" || me.role === "superadmin") return;

  var items = Array.prototype.slice.call(container.querySelectorAll(":scope > .shop-item:not(.ad-shop)"));
  if (items.length < 8) return;

  /* an ad that was dismissed must not come back, and one already on screen
     must not be duplicated by a later re-render */
  var present = {};
  Array.prototype.forEach.call(container.querySelectorAll(".ad-shop"), function (n) {
    present[n.getAttribute("data-ad")] = true;
  });
  var live = Object.keys(present).length;
  if (live >= 2) return;

  [8, 16].forEach(function (pos, i) {
    var anchor = items[pos - 1];
    if (!anchor) return;
    if (live >= 2) return;
    var picked = pickAd(data, i);
    if (!picked || present[picked.id]) return;
    var ad = adGridCard(picked);
    if (!ad) return;
    var tmp = document.createElement("div");
    tmp.innerHTML = ad;
    var node = tmp.firstElementChild;
    if (node) {
      anchor.parentNode.insertBefore(node, anchor.nextSibling);
      present[node.getAttribute("data-ad")] = true;
      live++;
    }
  });
}

/* store grids are filled by different code paths, so watch them instead */
(function watchStoreGrids() {
  if (!("MutationObserver" in window)) return;
  var seen = new WeakSet();
  function attach() {
    document.querySelectorAll('[id$="Container"]').forEach(function (el) {
      if (seen.has(el)) return;
      seen.add(el);
      new MutationObserver(function () {
        loadAds().then(function (data) { injectGridAds(el, data); });
      }).observe(el, { childList: true });
    });
  }
  document.addEventListener("DOMContentLoaded", attach);
  setTimeout(attach, 1200);
})();


/* a real AdSense unit, used when ADSENSE_CLIENT + ADSENSE_SLOT are set */
function adsenseUnit(data, extraClass) {
  /* without a slot id the loader script still runs auto ads, but a manual unit
     would be empty, so we only draw one when the slot is known */
  if (!data || !data.adsenseClient || !data.adsenseSlot) return "";
  var slot = data.adsenseSlot ? ' data-ad-slot="' + data.adsenseSlot + '"' : "";
  return '<div class="ad-card ad-card--network ' + (extraClass || "") + '">' +
    '<span class="ad-tag">Ad</span>' +
    '<ins class="adsbygoogle" style="display:block;width:100%;min-height:90px"' +
    ' data-ad-client="' + data.adsenseClient + '"' + slot +
    ' data-ad-format="auto" data-full-width-responsive="true"></ins>' +
    '</div>';
}

function pushAdsense() {
  try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
}


document.addEventListener("click", function (e) {
  var tab = e.target.closest && e.target.closest("[data-act]");
  if (!tab) return;
  document.querySelectorAll("[data-act]").forEach(function (b) { b.classList.remove("on"); });
  tab.classList.add("on");
  loadActivity(Number(tab.getAttribute("data-act")));
});

async function loadDashboard() {
  const token = getToken();
  if (!token) { showSection("authView"); document.getElementById("sidebar").style.display = "none"; return; }
  try {
    const r = await fetch(API + "/api/coins", { headers: { Authorization: "Bearer " + token } });

    /* only an actual auth failure ends the session. A rate limit or a 500 used
       to log the admin out a minute after signing in. */
    if (r.status === 401) {
      clearToken();
      try { localStorage.removeItem("adminUnlockedAt"); } catch (e) {}
      showSection("authView");
      document.getElementById("sidebar").style.display = "none";
      return;
    }

    const coinsData = r.ok ? await r.json() : {};

    /* the role can change on the server (promotion, restore). Refresh the cached
       copy so the admin panel does not silently vanish. */
    try {
      const pr = await fetch(API + "/api/profile/" + encodeURIComponent((JSON.parse(localStorage.getItem("userInfo") || "{}").username) || ""), {
        headers: { Authorization: "Bearer " + token },
      });
      if (pr.ok) {
        const pd = await pr.json();
        const fresh = pd.profile || {};
        if (fresh.role) {
          const info = JSON.parse(localStorage.getItem("userInfo") || "{}");
          if (info.role !== fresh.role) {
            info.role = fresh.role;
            localStorage.setItem("userInfo", JSON.stringify(info));
            currentUser = info;
          }
        }
      }
    } catch (e) {}
    const userInfo = JSON.parse(localStorage.getItem("userInfo") || "{}");
    currentUser = userInfo;
    document.getElementById("dashUsername").textContent = userInfo.displayName || userInfo.username || "User";
    document.getElementById("dashCoins").textContent = coinsData.coins != null ? coinsData.coins : (userInfo.coins || 0);
    renderAvatar(userInfo);
    document.getElementById("sidebar").style.display = "flex";
    showSection(initialSectionFromUrl());
    applyRoleToUi();
    loadNotifications();
    pollUnread(true);
    clearInterval(window.__unreadTimer);
    window.__unreadTimer = setInterval(function () { pollUnread(true); }, 25000);
    startChatStream();
    startFaceRefresh();
    loadPublicStats();
    loadTrending();
  } catch (e) { console.error(e); }
}

document.getElementById("uploadSkinBtn").onclick = async () => {
  const fileInput = document.getElementById("skinFile");
  const model = document.getElementById("skinModel").value;
  const msg = document.getElementById("skinMsg");
  if (!fileInput.files[0]) return showMsg(msg, "Pick a PNG file first.", false);
  const fd = new FormData(); fd.append("skin", fileInput.files[0]); fd.append("model", model);
  try {
    const r = await fetch(API + "/api/skin", { method: "POST", headers: { Authorization: "Bearer " + getToken() }, body: fd });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Upload failed", false);
    showMsg(msg, "Skin uploaded! Updating 3D view...", true);
    const info = JSON.parse(localStorage.getItem("userInfo") || "{}");
    info.hasSkin = true; info.skinModel = model; localStorage.setItem("userInfo", JSON.stringify(info));
    if (typeof window.refreshSkinViewer === "function") window.refreshSkinViewer();
    if (typeof window.refreshCapeViewer === "function") window.refreshCapeViewer();
    if (typeof window.refreshCosmeticsViewer === "function") window.refreshCosmeticsViewer();
  } catch (e) { showMsg(msg, "Network error", false); }
};

document.getElementById("removeSkinBtn").onclick = async () => {
  const msg = document.getElementById("skinMsg");
  try {
    const r = await fetch(API + "/api/skin", { method: "DELETE", headers: { Authorization: "Bearer " + getToken() } });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Failed", false);
    showMsg(msg, "Skin removed.", true);
    const info = JSON.parse(localStorage.getItem("userInfo") || "{}"); info.hasSkin = false; localStorage.setItem("userInfo", JSON.stringify(info));
    if (typeof window.refreshSkinViewer === "function") window.refreshSkinViewer();
  } catch (e) { showMsg(msg, "Network error", false); }
};

document.getElementById("skinModel").addEventListener("change", () => {
  if (typeof window.refreshSkinViewer === "function") window.refreshSkinViewer();
  if (typeof window.refreshCapeViewer === "function") window.refreshCapeViewer();
  if (typeof window.refreshCosmeticsViewer === "function") window.refreshCosmeticsViewer();
});

document.getElementById("uploadCapeBtn").onclick = async () => {
  const f = document.getElementById("capeFile"); const msg = document.getElementById("capeMsg");
  if (!f.files[0]) return showMsg(msg, "Pick cape PNG", false);
  const fd = new FormData(); fd.append("cape", f.files[0]);
  try {
    const r = await fetch(API + "/api/cape", { method: "POST", headers: { Authorization: "Bearer " + getToken() }, body: fd });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Failed", false);
    showMsg(msg, "Cape uploaded! Updating 3D preview...", true);
    const info = JSON.parse(localStorage.getItem("userInfo") || "{}"); info.hasCape = true; localStorage.setItem("userInfo", JSON.stringify(info));
    if (typeof window.refreshCapeViewer === "function") window.refreshCapeViewer();
    if (typeof window.refreshSkinViewer === "function") window.refreshSkinViewer();
    if (typeof window.refreshCosmeticsViewer === "function") window.refreshCosmeticsViewer();
  } catch (e) { showMsg(msg, "Network error", false); }
};

document.getElementById("removeCapeBtn").onclick = async () => {
  const msg = document.getElementById("capeMsg");
  try {
    const r = await fetch(API + "/api/cape", { method: "DELETE", headers: { Authorization: "Bearer " + getToken() } });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Failed", false);
    showMsg(msg, "Cape removed. Default cape will show.", true);
    const info = JSON.parse(localStorage.getItem("userInfo") || "{}"); info.hasCape = false; localStorage.setItem("userInfo", JSON.stringify(info));
    if (typeof window.refreshCapeViewer === "function") window.refreshCapeViewer();
  } catch (e) { showMsg(msg, "Network error", false); }
};

// 10-Day Daily Rewards System with Card Dissolve & Shift Logic
let currentStreakDay = 1;
let rewardClaimedToday = false;
let streakTimerInterval = null;

const REWARD_AMOUNTS = [100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500];

function render10DayRewards() {
  const grid = document.getElementById("rewardsStreakGrid");
  const btn = document.getElementById("claimRewardBtn");
  if (!grid) return;

  grid.innerHTML = "";
  for (let day = 1; day <= 10; day++) {
    const isClaimed = day < currentStreakDay;
    const isActive = day === currentStreakDay;
    const amount = REWARD_AMOUNTS[day - 1];

    const card = document.createElement("div");
    card.className = `reward-card ${isActive ? 'active' : ''} ${isClaimed ? 'claimed' : ''}`;
    card.id = `rewardCardDay${day}`;

    card.innerHTML = `
      <div class="reward-day-badge">Day ${day}</div>
      <div class="reward-icon">
        <i class="fas ${day === 10 ? 'fa-crown' : (isActive ? 'fa-box-open' : (isClaimed ? 'fa-check-circle' : 'fa-coins'))}"></i>
      </div>
      <div class="reward-coins">+${amount}</div>
      <div style="font-size:11px;color:var(--text-secondary);font-weight:600">
        ${isClaimed ? '<span style="color:var(--forest)">Claimed</span>' : (isActive ? (rewardClaimedToday ? '<span id="rewardCountdownTimer" style="color:var(--violet-deep)">24:00:00</span>' : '<span style="color:var(--gold)">Ready!</span>') : 'Locked')}
      </div>
    `;
    grid.appendChild(card);
  }

  if (rewardClaimedToday) {
    btn.disabled = true;
    btn.style.background = "var(--surface-3)";
    btn.style.color = "var(--text-muted)";
    btn.style.boxShadow = "none";
    btn.innerHTML = '<i class="fas fa-clock"></i> Next Reward in <span id="btnRewardTimer">24:00:00</span>';
    startRewardCountdownTimer();
  } else {
    btn.disabled = false;
    btn.style.background = "";
    btn.style.color = "";
    btn.style.boxShadow = "";
    btn.innerHTML = `<i class="fas fa-gift"></i> Claim Day ${currentStreakDay} Reward (+${REWARD_AMOUNTS[currentStreakDay - 1]} Coins)`;
    if (streakTimerInterval) clearInterval(streakTimerInterval);
  }
}

function startRewardCountdownTimer() {
  if (streakTimerInterval) clearInterval(streakTimerInterval);
  const now = Date.now();
  const nextClaimTime = now + 24 * 60 * 60 * 1000;

  streakTimerInterval = setInterval(() => {
    const diff = Math.max(0, nextClaimTime - Date.now());
    if (diff <= 0) {
      clearInterval(streakTimerInterval);
      rewardClaimedToday = false;
      render10DayRewards();
      return;
    }
    const hrs = String(Math.floor(diff / 3600000)).padStart(2, "0");
    const mins = String(Math.floor((diff % 3600000) / 60000)).padStart(2, "0");
    const secs = String(Math.floor((diff % 60000) / 1000)).padStart(2, "0");
    const timeStr = `${hrs}:${mins}:${secs}`;

    const timerEl = document.getElementById("rewardCountdownTimer");
    const btnTimerEl = document.getElementById("btnRewardTimer");
    if (timerEl) timerEl.textContent = timeStr;
    if (btnTimerEl) btnTimerEl.textContent = timeStr;
  }, 1000);
}

document.getElementById("claimRewardBtn").onclick = async () => {
  const msg = document.getElementById("rewardMsg");
  const btn = document.getElementById("claimRewardBtn");
  if (rewardClaimedToday) return;

  btn.disabled = true;
  try {
    const r = await fetch(API + "/api/daily-reward", { method: "POST", headers: { Authorization: "Bearer " + getToken() } });
    const data = await r.json();
    if (!r.ok) {
      showMsg(msg, data.error || "Already claimed today", false);
      btn.disabled = false;
      return;
    }

    const claimedAmount = REWARD_AMOUNTS[currentStreakDay - 1] || 100;
    showMsg(msg, `Day ${currentStreakDay} claimed! +${claimedAmount} coins! 🎉`, true);

    const activeCard = document.getElementById(`rewardCardDay${currentStreakDay}`);
    if (activeCard) {
      // Dissolve Vanish animation
      activeCard.classList.add("dissolve-vanish");
      setTimeout(() => {
        rewardClaimedToday = true;
        if (currentStreakDay < 10) currentStreakDay++;
        render10DayRewards();
      }, 550);
    } else {
      rewardClaimedToday = true;
      if (currentStreakDay < 10) currentStreakDay++;
      render10DayRewards();
    }

    const c = parseInt(document.getElementById("dashCoins").textContent) || 0;
    document.getElementById("dashCoins").textContent = c + claimedAmount;
  } catch (e) {
    showMsg(msg, "Network error", false);
    btn.disabled = false;
  }
};

/* The Admin Portal button is gone on purpose: admin access happens through the
   normal login form, and the admin panel appears by itself when the account
   has the admin role. These helpers stay for older cached pages. */
var adminBtnEl = document.getElementById("adminLoginBtn");
if (adminBtnEl) adminBtnEl.onclick = () => { var m = document.getElementById("adminLoginModal"); if (m) m.classList.add("active"); };
function closeAdminLoginModal() { var m = document.getElementById("adminLoginModal"); if (m) m.classList.remove("active"); }

var confirmAdminEl = document.getElementById("confirmAdminLoginBtn");
if (confirmAdminEl) confirmAdminEl.onclick = async () => {
  const username = document.getElementById("adminUsername").value.trim();
  const password = document.getElementById("adminPassword").value.trim();
  const msg = document.getElementById("adminLoginMsg");
  if (!username || !password) return showMsg(msg, "Enter username & password", false);
  try {
    const r = await fetch(API + "/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Failed", false);
    localStorage.setItem("token", data.token); localStorage.setItem("userInfo", JSON.stringify(data.user)); currentUser = data.user;
    showMsg(msg, "Admin login OK!", true);
    setTimeout(() => { closeAdminLoginModal(); loadDashboard(); }, 800);
  } catch (e) { showMsg(msg, "Network error", false); }
};

let currentUserActionId = null;
function openUserActionModal(id, username, role, isBanned) {
  currentUserActionId = id;
  document.getElementById("userActionUsername").textContent = username;
  document.getElementById("userRoleSelect").value = role === "superadmin" ? "admin" : role;
  document.getElementById("toggleBanBtn").innerHTML = isBanned ? '<i class="fas fa-check"></i> Unban' : '<i class="fas fa-ban"></i> Ban';
  document.getElementById("userActionModal").classList.add("active");
}
function closeUserActionModal() { document.getElementById("userActionModal").classList.remove("active"); }

document.getElementById("giftCoinsBtn").onclick = async () => {
  const amount = parseInt(document.getElementById("giftCoinsAmount").value); const msg = document.getElementById("userActionMsg");
  if (!amount || amount <= 0) return showMsg(msg, "Invalid amount", false);
  const r = await fetch(API + `/admin/users/${currentUserActionId}/gift-coins`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + getToken() }, body: JSON.stringify({ amount }) });
  const data = await r.json(); if (!r.ok) return showMsg(msg, data.error || "Failed", false);
  showMsg(msg, "Gifted " + amount + " coins!", true); loadUsersList();
};
document.getElementById("updateRoleBtn").onclick = async () => {
  const role = document.getElementById("userRoleSelect").value; const msg = document.getElementById("userActionMsg");
  const r = await fetch(API + `/admin/users/${currentUserActionId}/role`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + getToken() }, body: JSON.stringify({ role }) });
  const data = await r.json(); if (!r.ok) return showMsg(msg, data.error || "Failed", false); showMsg(msg, "Role updated", true); loadUsersList();
};
document.getElementById("toggleBanBtn").onclick = async () => {
  const isUnban = document.getElementById("toggleBanBtn").innerHTML.includes("Unban"); const msg = document.getElementById("userActionMsg");
  const r = await fetch(API + `/admin/users/${currentUserActionId}/ban`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + getToken() }, body: JSON.stringify({ ban: !isUnban, reason: document.getElementById("banReason").value || "No reason" }) });
  const data = await r.json(); if (!r.ok) return showMsg(msg, data.error || "Failed", false); showMsg(msg, isUnban ? "Unbanned" : "Banned", true); loadUsersList(); if (typeof loadBanList === "function") loadBanList(); closeUserActionModal();
};
document.getElementById("resetPasswordBtn").onclick = async () => {
  const newPassword = document.getElementById("newPassword").value.trim(); const msg = document.getElementById("userActionMsg");
  if (!newPassword || newPassword.length < 6) return showMsg(msg, "Min 6 chars", false);
  const r = await fetch(API + `/admin/users/${currentUserActionId}/reset-password`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + getToken() }, body: JSON.stringify({ newPassword }) });
  const data = await r.json(); if (!r.ok) return showMsg(msg, data.error || "Failed", false); showMsg(msg, "Password reset", true);
};
document.getElementById("deleteUserBtn").onclick = async () => {
  if (!confirm("Delete user permanently?")) return; const msg = document.getElementById("userActionMsg");
  const r = await fetch(API + `/admin/users/${currentUserActionId}`, { method: "DELETE", headers: { Authorization: "Bearer " + getToken() } });
  const data = await r.json(); if (!r.ok) return showMsg(msg, data.error || "Failed", false); showMsg(msg, "Deleted", true); closeUserActionModal(); loadUsersList();
};

async function loadUsersList() {
  if (!isAdminNow()) return;
  try {
    const r = await fetch(API + "/admin/users", { headers: { Authorization: "Bearer " + getToken() } });
    if (!r.ok) { document.getElementById("usersTableBody").innerHTML = "<tr><td colspan=5 style='padding:20px;color:var(--danger);text-align:center'>Failed</td></tr>"; return; }
    const data = await r.json();
    const tbody = document.getElementById("usersTableBody");
    if (!data.users || !data.users.length) { tbody.innerHTML = "<tr><td colspan=5 style='padding:20px;text-align:center;color:var(--text-secondary)'>No users</td></tr>"; return; }
    tbody.innerHTML = data.users.map(u => `<tr style="border-bottom:1px solid var(--border-color)">
      <td style="padding:14px;font-weight:600">${u.username}</td>
      <td style="padding:14px;color:var(--violet-deep)"><i class="fas fa-coins"></i> ${u.coins}</td>
      <td style="padding:14px"><span class="tier-badge ${u.role === 'admin' || u.role === 'superadmin' ? 'tier-premium' : 'tier-free'}">${u.role}</span></td>
      <td style="padding:14px">${u.isBanned ? '<span style="color:var(--danger);font-weight:700">Banned</span>' : '<span style="color:var(--forest);font-weight:700">Active</span>'}</td>
      <td style="padding:14px"><button class="secondary" style="padding:6px 12px;font-size:12px" onclick="openUserActionModal('${u._id}','${u.username}','${u.role}',${!!u.isBanned})"><i class="fas fa-cog"></i></button></td>
    </tr>`).join("");
  } catch (e) { console.error(e); }
}

async function loadBanList() {
  if (!isAdminNow()) return;
  const tbody = document.getElementById("bansTableBody");
  try {
    const r = await fetch(API + "/admin/bans", { headers: { Authorization: "Bearer " + getToken() } });
    if (!r.ok) { tbody.innerHTML = "<tr><td colspan=6 style='padding:20px;color:var(--danger);text-align:center'>Failed to load</td></tr>"; return; }
    const data = await r.json();
    const bans = data.bans || [];
    if (!bans.length) { tbody.innerHTML = "<tr><td colspan=6 style='padding:24px;text-align:center;color:var(--text-secondary)'>No banned users yet.</td></tr>"; return; }
    tbody.innerHTML = bans.map(u => `<tr style="border-bottom:1px solid var(--border-color)">
      <td style="padding:14px;font-weight:600">${u.username}</td>
      <td style="padding:14px;color:var(--text-secondary);font-size:13px">${u.banReason || '-'}</td>
      <td style="padding:14px">${u.bannedBy || '-'}</td>
      <td style="padding:14px;font-size:12px">${u.bannedAt ? new Date(u.bannedAt).toLocaleString() : '-'}</td>
      <td style="padding:14px;font-size:12px">${u.banExpiresAt ? new Date(u.banExpiresAt).toLocaleString() : 'Permanent'}</td>
      <td style="padding:14px"><button style="padding:6px 12px;font-size:12px;background:linear-gradient(150deg,#2b9c64,var(--forest-dark))" onclick="unbanFromList('${u._id}','${u.username}')"><i class="fas fa-check"></i> Unban</button></td>
    </tr>`).join("");
  } catch (e) { console.error(e); tbody.innerHTML = "<tr><td colspan=6 style='padding:20px;color:var(--danger);text-align:center'>Error</td></tr>"; }
}

async function unbanFromList(userId, username) {
  const msg = document.getElementById("banListMsg");
  try {
    const r = await fetch(API + `/admin/users/${userId}/ban`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + getToken() }, body: JSON.stringify({ ban: false }) });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Failed", false);
    showMsg(msg, username + " unbanned!", true);
    loadBanList(); loadUsersList();
  } catch (e) { showMsg(msg, "Network error", false); }
}

document.getElementById("uploadAssetBtn").onclick = async () => {
  const fileInput = document.getElementById("assetFile");
  const iconInput = document.getElementById("assetIconFile");
  const previewInput = document.getElementById("assetPreviewFile");
  const name = document.getElementById("assetName").value.trim();
  const category = document.getElementById("assetCategory").value;
  const lore = document.getElementById("assetLore") ? document.getElementById("assetLore").value.trim() : "";
  const version = document.getElementById("assetVersion").value.trim();
  const supportedVersions = document.getElementById("assetSupportedVersions") ? document.getElementById("assetSupportedVersions").value.trim() : "";
  const coinCost = document.getElementById("assetCost").value;
  const description = document.getElementById("assetDesc").value.trim();
  const msg = document.getElementById("assetUploadMsg");

  if (!name) return showMsg(msg, "Asset name is required.", false);
  if (!fileInput.files[0] && !["capes", "cosmetics"].includes(category)) return showMsg(msg, "Please select a file to upload.", false);

  const fd = new FormData();
  if (fileInput.files[0]) fd.append("file", fileInput.files[0]);
  if (iconInput && iconInput.files[0]) fd.append("icon", iconInput.files[0]);
  if (previewInput && previewInput.files[0]) fd.append("preview", previewInput.files[0]);

  fd.append("name", name);
  fd.append("category", category);
  fd.append("lore", lore || "");
  fd.append("version", version || "1.0.0");
  fd.append("supportedVersions", supportedVersions || "1.20.1, 1.20.4, 1.19.4");
  fd.append("coinCost", coinCost || 0);
  fd.append("description", description || "");

  try {
    const r = await fetch(API + "/admin/assets", { method: "POST", headers: { Authorization: "Bearer " + getToken() }, body: fd });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Upload failed", false);
    showMsg(msg, "Asset / Launcher published successfully!", true);
    document.getElementById("assetName").value = "";
    if (document.getElementById("assetLore")) document.getElementById("assetLore").value = "";
    document.getElementById("assetVersion").value = "";
    if (document.getElementById("assetSupportedVersions")) document.getElementById("assetSupportedVersions").value = "";
    document.getElementById("assetCost").value = "0";
    document.getElementById("assetDesc").value = "";
    fileInput.value = "";
    if (iconInput) iconInput.value = "";
    if (previewInput) previewInput.value = "";
    loadAdminAssets();
  } catch (e) { showMsg(msg, "Network error during upload", false); }
};

async function loadAdminAssets() {
  if (!isAdminNow()) return;
  const tbody = document.getElementById("assetsTableBody");
  try {
    const r = await fetch(API + "/api/assets");
    const data = await r.json();
    if (!r.ok) { tbody.innerHTML = "<tr><td colspan=4 style='color:var(--danger);text-align:center'>Failed to load</td></tr>"; return; }
    const assets = data.assets || [];
    if (!assets.length) { tbody.innerHTML = "<tr><td colspan=4 style='padding:24px;text-align:center;color:var(--text-secondary)'>No assets uploaded yet</td></tr>"; return; }
    tbody.innerHTML = assets.map(a => `<tr style="border-bottom:1px solid var(--border-color)">
      <td style="padding:14px;font-weight:600">${a.name} (${a.version})</td>
      <td style="padding:14px;text-transform:capitalize">${a.category}</td>
      <td style="padding:14px;color:var(--violet-deep)">${a.coinCost > 0 ? '<i class="fas fa-coins"></i> ' + a.coinCost : 'Free'}</td>
      <td style="padding:14px"><button style="padding:6px 12px;font-size:12px;background:linear-gradient(150deg,#37493f,#1b2a22)" onclick="deleteAsset('${a._id}')"><i class="fas fa-trash"></i> Delete</button></td>
    </tr>`).join("");
  } catch (e) { tbody.innerHTML = "<tr><td colspan=4 style='color:var(--danger);text-align:center'>Error loading assets</td></tr>"; }
}

async function deleteAsset(id) {
  if (!confirm("Are you sure you want to delete this asset?")) return;
  const msg = document.getElementById("assetListMsg");
  try {
    const r = await fetch(API + `/admin/assets/${id}`, { method: "DELETE", headers: { Authorization: "Bearer " + getToken() } });
    const data = await r.json();
    if (!r.ok) return showMsg(msg, data.error || "Failed to delete", false);
    showMsg(msg, "Asset deleted successfully!", true);
    loadAdminAssets();
  } catch (e) { showMsg(msg, "Network error during deletion", false); }
}

document.getElementById("refreshAssetsBtn").onclick = () => loadAdminAssets();

async function loadPublicAssets(category) {
  const targetCategory = category === "fearlauncher" ? "launcher" : category;
  const containerId = category + "Container";
  const container = document.getElementById(containerId);
  if (!container) return;

  try {
    const r = await fetch(API + `/api/assets?category=${targetCategory}`);
    const data = await r.json();
    if (!r.ok) { container.innerHTML = "<p style='color:var(--danger)'>Failed to load dynamic assets.</p>"; return; }
    const assets = data.assets || [];
    if (!assets.length) {
      container.innerHTML = `<div style='grid-column: 1 / -1; padding: 40px; text-align: center;'><p style='color:var(--text-secondary)'>No ${category} releases available yet. Admins can upload them from the Admin Assets panel!</p></div>`;
      return;
    }

    if (category === "fearlauncher") {
      container.innerHTML = assets.map(a => `
        <div class="card" style="background: linear-gradient(150deg, #ffffff 0%, var(--surface-2) 100%); border: 1px solid var(--border-hover); margin-bottom: 24px; padding: 24px;">
          <div style="display: flex; gap: 24px; flex-wrap: wrap; align-items: flex-start;">
            ${a.previewUrl ? `
              <div style="flex: 1; min-width: 280px; max-width: 420px; border-radius: 18px; overflow: hidden; border: 1px solid var(--border-color); box-shadow: var(--shadow-1);">
                <img src="${a.previewUrl}" alt="Launcher Preview" style="width:100%; display:block; object-fit:cover; height: 220px;" />
              </div>
            ` : (a.iconUrl ? `
              <div style="width: 100px; height: 100px; border-radius: 20px; border: 1px solid var(--border-color); overflow: hidden; display: flex; align-items: center; justify-content: center; background: var(--surface-3);">
                <img src="${a.iconUrl}" alt="Launcher Icon" style="max-width:100%; max-height:100%; object-fit:contain;" />
              </div>
            ` : `
              <div style="width: 100px; height: 100px; border-radius: 20px; border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: center; background: rgba(255,0,72,0.15); color: var(--primary-red); font-size: 40px;">
                <i class="fas fa-rocket"></i>
              </div>
            `)}

            <div style="flex: 2; min-width: 260px;">
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 8px;">
                <h3 style="font-family:'Outfit',sans-serif; font-size: 24px; font-weight: 800; color: var(--text-primary);">${a.name} <span style="font-size:14px; color:var(--primary-red); margin-left:8px;">${a.version}</span></h3>
                <span class="tier-badge tier-premium"><i class="fas fa-download"></i> ${a.downloadsCount || 0} Downloads</span>
              </div>

              ${a.lore ? `<p style="font-style: italic; color: var(--gold); font-size: 14px; font-weight: 600; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;"><i class="fas fa-scroll"></i> "${a.lore}"</p>` : ''}

              <div class="md">${a.description ? renderMarkdown(a.description) : '<p class="md-p">Official FearLauncher Client distribution for CraftynMC.</p>'}</div>

              <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 20px;">
                <span style="font-size: 12px; font-weight: 700; color: var(--text-secondary);">Supported MC:</span>
                ${(a.supportedVersions && a.supportedVersions.length ? a.supportedVersions : ["1.20.1", "1.20.4"]).map(v => `<span style="background: var(--forest-light); padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 600; color: var(--forest-dark); border: 1px solid var(--border-color);">${v}</span>`).join('')}
              </div>

              <div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap;">
                <button onclick="purchaseAndDownloadAsset('${a._id}')" style="padding: 14px 32px; font-size: 16px;">
                  <i class="fas fa-download"></i> ${a.coinCost > 0 ? `Buy & Download (${a.coinCost} Coins)` : 'Free Download'}
                </button>
                <span style="font-size: 12px; color: var(--text-secondary);"><i class="fas fa-shield-alt" style="color:var(--forest);"></i> Verified Virus-Free Binary</span>
              </div>
            </div>
          </div>
        </div>
      `).join("");
    } else {
      let iconClass = "fa-cube";
      if (category === "plugins") iconClass = "fa-plug";
      if (category === "resources") iconClass = "fa-box";
      if (category === "shaders") iconClass = "fa-sun";

      /* thin ID-card style rows + a search bar above them */
      container.classList.remove("grid-3");
      container.classList.add("asset-list");
      container.innerHTML =
        '<div class="asset-search">' +
          '<i class="fas fa-magnifying-glass"></i>' +
          '<input id="assetQ_' + category + '" type="search" placeholder="Search ' + category + '..." autocomplete="off" aria-label="Search ' + category + '" />' +
        '</div>' +
        '<div class="asset-rows" id="assetRows_' + category + '">' +
          assets.map(a => `
            <div class="asset-row shop-item" data-project="${a._id || a.id}" role="button" tabindex="0">
              <span class="asset-row-logo">${assetArt(a, iconClass)}</span>
              <span class="asset-row-body">
                <b class="asset-row-title">${a.name}</b>
                <span class="asset-row-desc">${a.description ? mdPreview(a.description) : 'No description provided.'}</span>
              </span>
              <span class="asset-row-side">
                <span class="shop-item-price">${a.coinCost > 0 ? `<i class="fas fa-coins"></i> ${a.coinCost}` : 'FREE'}</span>
                <button class="asset-row-dl" onclick="event.stopPropagation();purchaseAndDownloadAsset('${a._id}')" aria-label="Download ${a.name}">
                  <i class="fas fa-download"></i>
                </button>
              </span>
            </div>
          `).join("") +
        '</div>' +
        '<p class="asset-empty" hidden>No projects match your search.</p>';

      var qEl = document.getElementById("assetQ_" + category);
      if (qEl) {
        qEl.addEventListener("input", function () {
          var term = qEl.value.trim().toLowerCase();
          var rows = container.querySelectorAll(".asset-row");
          var shown = 0;
          Array.prototype.forEach.call(rows, function (row) {
            var hit = !term || (row.textContent || "").toLowerCase().indexOf(term) !== -1;
            row.style.display = hit ? "" : "none";
            if (hit) shown++;
          });
          var empty = container.querySelector(".asset-empty");
          if (empty) empty.hidden = shown > 0;
        });
      }
    }
  } catch (e) { container.innerHTML = "<p style='color:var(--danger)'>Error loading resources.</p>"; }
}

async function purchaseAndDownloadAsset(id) {
  const token = getToken();

  try {
    /* free assets download without an account; paid ones answer 401 */
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;

    const r = await fetch(API + `/api/assets/${id}/download`, {
      method: "POST",
      headers: headers
    });
    const data = await r.json();
    if (!r.ok) {
      if (r.status === 401) {
        alert(data.error || "Create a free account to get this paid item.");
        showSection("authView");
        return;
      }
      alert(data.error || "Failed to initiate download.");
      return;
    }

    if (data.userCoins !== undefined) {
      document.getElementById("dashCoins").textContent = data.userCoins;
      const info = JSON.parse(localStorage.getItem("userInfo") || "{}");
      info.coins = data.userCoins;
      localStorage.setItem("userInfo", JSON.stringify(info));
    }

    const link = document.createElement("a");
    link.href = data.downloadUrl;
    link.download = data.downloadUrl.split("/").pop();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    alert("Download started successfully!");
  } catch (e) {
    alert("An error occurred during asset download checkout.");
  }
}

document.getElementById("refreshBansBtn").onclick = () => loadBanList();

document.getElementById("searchUserInput").addEventListener("input", e => {
  const q = e.target.value.toLowerCase();
  document.querySelectorAll("#usersTableBody tr").forEach(row => { const n = row.cells[0]?.textContent.toLowerCase() || ""; row.style.display = n.includes(q) ? "" : "none"; });
});

async function loadAdminStats() {
  if (!isAdminNow()) return;
  try {
    const r = await fetch(API + "/admin/stats", { headers: { Authorization: "Bearer " + getToken() } });
    if (!r.ok) return;
    const s = await r.json();
    document.getElementById("adminTotalUsers").textContent = s.totalUsers || 0;
    document.getElementById("adminActiveUsers").textContent = s.activeUsers || 0;
    document.getElementById("adminTotalCoins").textContent = s.totalCoins || 0;
    document.getElementById("adminBannedCount").textContent = s.bannedUsers || 0;
    const sec = s.serverUptime || 0; document.getElementById("serverUptime").textContent = Math.floor(sec / 3600) + "h " + Math.floor((sec % 3600) / 60) + "m";
    document.getElementById("memoryUsage").textContent = ((s.memoryUsage?.heapUsed || 0) / 1024 / 1024).toFixed(1) + " MB";
    const ar = await fetch(API + "/admin/activity", { headers: { Authorization: "Bearer " + getToken() } });
    if (ar.ok) { const ad = await ar.json(); document.getElementById("recentActivity").innerHTML = (ad.activity || []).slice(0, 5).map(i => `<div style="padding:10px 0;border-bottom:1px solid var(--border-color)">${i.details}</div>`).join("") || "No activity"; }
  } catch (e) { console.error(e); }
}

// Realistic Wall Fissure Cracking Click Handler
document.addEventListener("click", e => {
  const btn = e.target.closest("button, .nav-item, .sidebar-toggle-btn, .mobile-nav-toggle, .feature-card, .shop-item, .reward-card, .sidebar a, .sidebar button");
  if (!btn) return;

  const rect = btn.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;
  const w = btn.offsetWidth;
  const h = btn.offsetHeight;

  if (w <= 10 || h <= 10) return;

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "wall-crack-svg");
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

  // Generate 6-8 branching fissure fracture lines radiating from click coordinates
  const branchCount = 7;
  for (let i = 0; i < branchCount; i++) {
    const baseAngle = (i / branchCount) * Math.PI * 2 + (Math.random() * 0.4 - 0.2);
    let currX = clickX;
    let currY = clickY;
    let pathD = `M ${currX} ${currY}`;

    const segments = 3 + Math.floor(Math.random() * 3);
    for (let s = 0; s < segments; s++) {
      const segLen = 15 + Math.random() * 30;
      const segAngle = baseAngle + (Math.random() * 0.6 - 0.3);
      currX += Math.cos(segAngle) * segLen;
      currY += Math.sin(segAngle) * segLen;
      pathD += ` L ${currX.toFixed(1)} ${currY.toFixed(1)}`;
    }

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("class", "crack-line");
    path.setAttribute("d", pathD);
    path.style.animationDelay = `${(i * 20)}ms`;
    svg.appendChild(path);
  }

  const origPos = window.getComputedStyle(btn).position;
  if (origPos === "static") btn.style.position = "relative";

  btn.appendChild(svg);
  setTimeout(() => svg.remove(), 500);
});

// Interactive Mouse & Touch Drag Handler for Feature Carousel
(function initDraggableCarousel() {
  const wrap = document.getElementById("featureCarouselWrap");
  const track = document.getElementById("featureCarouselTrack");
  if (!wrap || !track) return;

  let isDragging = false;
  let startX = 0;
  let currentTranslate = 0;
  let prevTranslate = 0;

  function getX(e) {
    return e.type.includes("touch") ? e.touches[0].clientX : e.clientX;
  }

  function startDrag(e) {
    isDragging = true;
    startX = getX(e);
    track.style.transition = "none";
  }

  function moveDrag(e) {
    if (!isDragging) return;
    const currentX = getX(e);
    const deltaX = currentX - startX;
    currentTranslate = prevTranslate + deltaX;

    // Bounds limit
    const minTranslate = wrap.offsetWidth - track.scrollWidth;
    if (currentTranslate > 0) currentTranslate = 0;
    if (currentTranslate < minTranslate) currentTranslate = minTranslate;

    track.style.transform = `translateX(${currentTranslate}px)`;
  }

  function endDrag() {
    if (!isDragging) return;
    isDragging = false;
    prevTranslate = currentTranslate;
    track.style.transition = "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)";
  }

  wrap.addEventListener("mousedown", startDrag);
  wrap.addEventListener("mousemove", moveDrag);
  wrap.addEventListener("mouseup", endDrag);
  wrap.addEventListener("mouseleave", endDrag);

  wrap.addEventListener("touchstart", startDrag, { passive: true });
  wrap.addEventListener("touchmove", moveDrag, { passive: true });
  wrap.addEventListener("touchend", endDrag);
})();

createParticles();
if (getToken()) loadDashboard(); else { document.getElementById("sidebar").style.display = "none"; showSection("authView"); }

/* the announcement is public — new visitors see it too.
   Force it any time with ?announce=1, or window.showAnnouncement() in the console. */
window.showAnnouncement = function () {
  if (!annData) annData = ANN_FALLBACK;
  renderAnnouncement(annData);
  openAnnouncement();
};
try {
  if (/[?&]announce=1/.test(location.search)) {
    annData = ANN_FALLBACK;
    renderAnnouncement(annData);
    openAnnouncement();
    renderLandingAd();
  } else {
    loadAnnouncement();
    renderLandingAd();
  }
} catch (e) { loadAnnouncement(); }