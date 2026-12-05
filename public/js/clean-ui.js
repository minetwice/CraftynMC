/* CraftynMC — Clean UI
 * ------------------------------------------------------------------
 * Loaded after every other design script, so it wins.
 *
 *  1. Kills the decorative animation layers (leaf float, vine, pixel
 *     loader, fog, drain, mosaic motion). Nothing moves on its own.
 *  2. Removes red from the whole interface.
 *  3. Fixes card colours and spacing so panels read cleanly.
 */
(function () {
  "use strict";
  if (window.__flCleanUi) return;
  window.__flCleanUi = true;

  var css = `
  /* ---------- 1. no animation, anywhere ---------- */
  *, *::before, *::after{
    animation: none !important;
    animation-name: none !important;
    animation-duration: 0s !important;
    animation-delay: 0s !important;
    animation-iteration-count: 1 !important;
    transition: none !important;
  }
  /* the only two things allowed to react */
  a, button, .btn, input, select, textarea, .nav-item, .nav-link{
    transition: background-color .12s ease, border-color .12s ease, color .12s ease !important;
  }
  .card, .stat-card, .banner-card, .carousel-card, .shop-item, .project-card,
  .asset-card, .panel, [class*="card"]{
    animation: none !important;
    animation-name: none !important;
    transform: none !important;
    transition: border-color .12s ease, box-shadow .12s ease !important;
  }
  .card:hover, .stat-card:hover, .project-card:hover, .asset-card:hover,
  [class*="card"]:hover{
    transform: none !important;
  }
  /* entry animations that scripts add inline */
  [style*="animation"]{ animation: none !important; }
  /* keep the two things that must still animate */
  .btn-primary, button, a, .card, .stat-card{
    transition: background-color .12s ease, border-color .12s ease, transform .12s ease !important;
  }
  #birchFog, #vineLayer, #vine, .vine-layer, #pixelLoader, #pixelWipe,
  #flPixelDrain, .pixel-drain, #flVineDrain, .leaf, .leaf-float{
    display: none !important;
  }
  .card, .stat-card, .banner-card, .carousel-card, .shop-item, .project-card, .asset-card{
    transform: none !important;
  }
  .card:hover, .stat-card:hover, .project-card:hover, .asset-card:hover{
    transform: none !important;
  }

  /* ---------- 2. no red anywhere ---------- */
  .btn-danger, .badge-danger, .danger, .alert-danger, .error, .text-danger{
    background: #fdecec !important; color: #8a1c1c !important; border-color: #f3c9c9 !important;
  }
  .btn-danger:hover{ background: #fbdcdc !important; }
  a:not(.btn):not(.btn-primary), .link{ color: #2f6fbf !important; }
  a:not(.btn):not(.btn-primary):hover{ color: #1d4f8f !important; }
  .active, .nav-item.active, .nav-link.active{
    background: linear-gradient(135deg, rgba(142,209,92,.34), rgba(111,191,74,.16)) !important;
    color: #14351c !important;
    border-color: rgba(63,122,42,.32) !important;
  }
  .progress-bar, .progress > div, .bar-fill{
    background: linear-gradient(90deg, #8ed15c, #3f7a2a) !important;
  }
  .online, .status-online, .dot-online{ background: #2ee6a8 !important; }

  /* ---------- 3. cards: clean, readable, consistent ---------- */
  .card, .stat-card, .banner-card, .carousel-card, .shop-item,
  .project-card, .asset-card, .panel{
    background: #ffffff !important;
    border: 1px solid rgba(18,34,43,.10) !important;
    border-radius: 14px !important;
    color: #12222b !important;
    box-shadow: 0 1px 2px rgba(18,34,43,.06), 0 8px 20px -14px rgba(18,34,43,.28) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    padding: 16px !important;
  }
  .card:hover, .stat-card:hover, .project-card:hover, .asset-card:hover{
    background: #ffffff !important;
    border-color: rgba(63,122,42,.42) !important;
    box-shadow: 0 2px 6px rgba(18,34,43,.08), 0 12px 26px -16px rgba(18,34,43,.32) !important;
  }
  .card h1,.card h2,.card h3,.card h4,.card-title,.stat-value{
    color: #12222b !important; letter-spacing: -.01em !important;
  }
  .card p,.card small,.card span:not(.badge):not(.tag),.stat-label,.muted{
    color: rgba(18,34,43,.64) !important;
  }
  .stat-value{ font-weight: 800 !important; }

  /* tags + badges */
  .badge, .tag, .chip, .pill{
    background: #f3f7ef !important; color: #2f5c1e !important;
    border: 1px solid rgba(63,122,42,.24) !important;
    border-radius: 6px !important; font-weight: 700 !important;
  }

  /* buttons */
  .btn, button.btn{
    border-radius: 10px !important;
    font-weight: 700 !important;
    transition: background-color .12s ease, border-color .12s ease !important;
  }
  .btn-primary, button.btn-primary, .primary-btn{
    background: #3f7a2a !important;
    border: 1px solid #3f7a2a !important;
    color: #fff !important;
    box-shadow: none !important;
  }
  .btn-primary:hover{ background: #35671f !important; }

  /* the sidebar reads cleanly and scrolls */
  .sidebar, .nav-sidebar, aside.sidebar{
    background: #ffffff !important;
    border-right: 1px solid rgba(18,34,43,.10) !important;
    backdrop-filter: none !important;
    overflow-y: auto !important;
  }
  .sidebar .nav-item, .sidebar .nav-link, .sidebar button{
    flex: 0 0 auto !important;
    color: rgba(18,34,43,.74) !important;
    border-radius: 9px !important;
  }
  .sidebar .nav-item:hover, .sidebar .nav-link:hover, .sidebar button:hover{
    background: #f2f8ec !important; color: #12222b !important;
  }

  /* inputs + modals */
  input, textarea, select{
    background: #fff !important; color: #12222b !important;
    border: 1px solid rgba(18,34,43,.16) !important; border-radius: 9px !important;
  }
  input:focus, textarea:focus, select:focus{
    border-color: #3f7a2a !important;
    box-shadow: 0 0 0 3px rgba(111,191,74,.16) !important;
  }
  .modal, .modal-content, .popup{
    background: #fff !important; color: #12222b !important;
    border: 1px solid rgba(18,34,43,.10) !important; border-radius: 16px !important;
    box-shadow: 0 24px 60px -30px rgba(18,34,43,.5) !important;
  }
  h1,h2,h3,h4,.section-title,.page-title{ color: #12222b !important; }

  /* the forest background must stay visible: only a light veil, never a wall */
  body::before{
    filter: none !important;
    opacity: 1 !important;
    z-index: -2 !important;
    background-size: cover !important;
    background-position: center 42% !important;
    background-attachment: fixed !important;
  }
  body::after{
    z-index: -1 !important;
    background:
      linear-gradient(180deg,
        rgba(255,255,255,.62) 0%,
        rgba(255,255,255,.34) 26%,
        rgba(247,252,244,.24) 52%,
        rgba(238,249,236,.46) 80%,
        rgba(223,240,207,.78) 100%) !important;
  }
  /* the app itself must not paint over the photo */
  body, html{ background: #eaf7fd !important; }
  main, .container, .main-content, #mainContent, .app, .wrapper{
    background: transparent !important;
  }

  @media (prefers-reduced-motion: reduce){
    *{ animation: none !important; transition: none !important; }
  }
  `;

  function boot() {
    if (document.getElementById("flCleanUi")) return;
    var st = document.createElement("style");
    st.id = "flCleanUi";
    st.textContent = css;
    document.head.appendChild(st);

    // remove the decorative nodes if any script already added them
    ["birchFog", "vineLayer", "vine", "pixelLoader", "pixelWipe", "flVineDrain"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
