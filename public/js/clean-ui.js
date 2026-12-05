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


  /* ============================================================
     4. PALETTE LOCK — one set of colours, nothing else allowed
        ink      #12222b   paper   #ffffff
        forest   #3f7a2a   leaf    #6fbf4a   mint #2ee6a8
        sky      #2f6fbf   sand    #f3f7ef   line rgba(18,34,43,.10)
     ============================================================ */

  /* kill the leftover hot pink / red from the older design layer */
  :root{
    --accent: #3f7a2a;
    --accent-2: #6fbf4a;
    --accent-soft: #f3f7ef;
    --link: #2f6fbf;
    --ink: #12222b;
    --paper: #ffffff;
    --line: rgba(18,34,43,.10);
    --muted: rgba(18,34,43,.62);
    /* remap the old tokens so anything still using them lands on the new palette */
    --red: #3f7a2a; --crimson: #3f7a2a; --flare: #6fbf4a;
    --vivid-red: #3f7a2a; --brand: #3f7a2a; --primary: #3f7a2a;
    --grad: linear-gradient(135deg, #6fbf4a, #3f7a2a);
    --grad-soft: linear-gradient(135deg, rgba(111,191,74,.22), rgba(63,122,42,.12));
  }

  /* anything that still sets the old pink-red by hand */
  [style*="ff1e5c"], [style*="FF1E5C"],
  [style*="ff2d55"], [style*="FF2D55"],
  [style*="e0115f"], [style*="E0115F"]{
    background: #3f7a2a !important;
    border-color: #3f7a2a !important;
    color: #fff !important;
  }

  /* gradients everywhere become the forest gradient */
  [class*="gradient"], .hero, .banner, .hero-card, .featured,
  .btn-primary, .cta, .badge-accent{
    background-image: none !important;
  }
  .hero-card, .featured, .banner-card{
    background: linear-gradient(135deg, #ffffff, #f6faf2) !important;
    border: 1px solid var(--line) !important;
  }

  /* links, active states, progress: sky + forest only */
  a:not(.btn):not(.btn-primary){ color: var(--link) !important; }
  a:not(.btn):not(.btn-primary):hover{ color: #1d4f8f !important; }
  .active, .nav-item.active, .nav-link.active, [aria-current="page"]{
    background: var(--accent-soft) !important;
    color: #14351c !important;
    border-color: rgba(63,122,42,.30) !important;
  }
  .progress-bar, .progress > div, .bar-fill, meter::-webkit-meter-optimum-value{
    background: var(--accent) !important;
  }

  /* status colours: mint / amber / sky, never red */
  .online, .dot-online, .status-online{ background: #2ee6a8 !important; }
  .offline, .dot-offline, .status-offline{ background: #c9d2d8 !important; }
  .pending, .warning, .status-pending{
    background: #fdf6e6 !important; color: #8a5a00 !important;
    border-color: rgba(232,160,44,.32) !important;
  }
  .danger, .error, .status-banned{
    background: #f7f2f2 !important; color: #7a4a4a !important;
    border-color: rgba(18,34,43,.14) !important;
  }

  /* one border colour, one radius, one shadow */
  .card, .stat-card, .banner-card, .carousel-card, .shop-item, .project-card,
  .asset-card, .panel, [class*="card"], .modal, .modal-content, input, select, textarea{
    border-color: var(--line) !important;
  }
  .card, .stat-card, .banner-card, .carousel-card, .shop-item, .project-card,
  .asset-card, .panel, [class*="card"]{
    border-radius: 14px !important;
    background: var(--paper) !important;
    box-shadow: 0 1px 2px rgba(18,34,43,.05), 0 10px 24px -18px rgba(18,34,43,.30) !important;
  }

  /* the sidebar: paper, one accent, nothing else */
  .sidebar, .nav-sidebar, aside.sidebar{
    background: var(--paper) !important;
    border-right: 1px solid var(--line) !important;
  }
  .sidebar .nav-item, .sidebar .nav-link, .sidebar button{
    color: var(--muted) !important;
  }
  .sidebar .nav-item:hover, .sidebar .nav-link:hover, .sidebar button:hover{
    background: var(--accent-soft) !important;
    color: var(--ink) !important;
  }
  .sidebar svg, .sidebar i{ color: inherit !important; }


  /* ============================================================
     5. CARD v2 — no dark/grey cards, one clean surface, better grid
     ============================================================ */

  /* the dark grey cards from the older layer */
  [style*="1b1e29"], [style*="1B1E29"],
  [style*="232633"], [style*="0b0d14"], [style*="07080c"]{
    background: #ffffff !important;
    color: #12222b !important;
    border-color: rgba(18,34,43,.10) !important;
  }

  .card, .stat-card, .banner-card, .carousel-card, .shop-item,
  .project-card, .asset-card, .panel, [class*="card"]{
    position: relative !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 8px !important;
    padding: 18px 18px 16px !important;
    background: #ffffff !important;
    background-image: none !important;
    border: 1px solid rgba(18,34,43,.10) !important;
    border-radius: 16px !important;
    color: #12222b !important;
    box-shadow: 0 1px 2px rgba(18,34,43,.05) !important;
    overflow: hidden !important;
    min-height: 0 !important;
  }
  /* a 3px forest bar along the top — the only decoration a card gets */
  .card::before, .stat-card::before, .project-card::before,
  .asset-card::before, .panel::before, [class*="card"]::before{
    content: "" !important;
    position: absolute !important;
    left: 0 !important; right: 0 !important; top: 0 !important;
    height: 3px !important;
    background: #3f7a2a !important;
    opacity: .9 !important;
    border-radius: 16px 16px 0 0 !important;
  }
  .card:hover, .stat-card:hover, .project-card:hover, .asset-card:hover,
  [class*="card"]:hover{
    border-color: rgba(63,122,42,.38) !important;
    box-shadow: 0 2px 4px rgba(18,34,43,.06), 0 10px 22px -16px rgba(18,34,43,.28) !important;
    background: #ffffff !important;
  }

  /* headings inside a card */
  .card h1,.card h2,.card h3,.card h4,.card-title,[class*="card"] h3{
    color: #12222b !important;
    font-size: 15px !important;
    font-weight: 700 !important;
    letter-spacing: -.01em !important;
    margin: 0 !important;
    line-height: 1.3 !important;
  }
  .card p,.card small,.card .muted,.stat-label,[class*="card"] p{
    color: rgba(18,34,43,.60) !important;
    font-size: 12.5px !important;
    line-height: 1.55 !important;
    margin: 0 !important;
  }
  .stat-value, .card .big, [class*="card"] .value{
    color: #12222b !important;
    font-size: 26px !important;
    font-weight: 800 !important;
    letter-spacing: -.03em !important;
    line-height: 1.1 !important;
    font-variant-numeric: tabular-nums !important;
  }

  /* the grids: even columns, even gaps, cards the same height */
  .grid, .grid-2, .grid-3, .grid-4, .cards-grid, .asset-grid,
  .project-grid, .panel-grid, .dashboard-grid, [class*="grid"]{
    display: grid !important;
    gap: 14px !important;
    align-items: stretch !important;
  }
  .grid-2, [class*="grid-2"]{ grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)) !important; }
  .grid-3, [class*="grid-3"]{ grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)) !important; }
  .grid-4, [class*="grid-4"]{ grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)) !important; }
  .cards-grid, .asset-grid, .project-grid, .panel-grid, .dashboard-grid, .grid{
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)) !important;
  }

  @media (max-width: 900px){
    .grid, .grid-2, .grid-3, .grid-4, .cards-grid, .asset-grid,
    .project-grid, .panel-grid, .dashboard-grid, [class*="grid"]{
      grid-template-columns: 1fr !important;
      gap: 12px !important;
    }
    .card, .stat-card, [class*="card"]{ padding: 16px !important; border-radius: 14px !important; }
    .stat-value, .card .big{ font-size: 22px !important; }
  }


  /* ============================================================
     6. DARK-THEME ERADICATION
        index.html ships a dark theme: rgba(10,12,18,.6) panels,
        rgba(255,255,255,.05) glass, #00ff88 / #ff0048 / #ffd700 neon.
        All of it is overridden here, by value and by role.
     ============================================================ */

  /* ---- any element still carrying a dark inline background ---- */
  [style*="rgba(10,12,18"], [style*="rgba(4,5,10"],
  [style*="rgba(0,0,0"], [style*="rgba(255,255,255,.0"],
  [style*="rgba(255,255,255,.1"]{
    background: #ffffff !important;
    color: #12222b !important;
    border-color: rgba(18,34,43,.10) !important;
  }

  /* ---- structural surfaces ---- */
  body, html{ background: #eaf7fd !important; color: #12222b !important; }

  .section, .page, .view-section, section.section,
  .container, .content, .main, .main-content, .wrapper, .page-wrap{
    background: transparent !important;
  }

  .topbar, .navbar, .header, .site-header, .sidebar, .nav-sidebar, aside.sidebar,
  .footer, footer, .site-footer{
    background: #ffffff !important;
    border-color: rgba(18,34,43,.10) !important;
    color: #12222b !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }

  /* panels, modals, popups, dropdowns, tables — all paper */
  .modal, .modal-content, .modal-box, .popup, .dialog, .sheet, .drawer,
  .dropdown, .dropdown-menu, .menu, .tooltip, .toast, .notice, .alert,
  .table, table, thead, tbody, tr, td, th, .list, .list-item, .item,
  .panel, .box, .tile, .well, .card-header, .card-body, .card-footer,
  .accordion, .tab, .tab-panel, .empty-state{
    background: #ffffff !important;
    background-image: none !important;
    color: #12222b !important;
    border-color: rgba(18,34,43,.10) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    box-shadow: none !important;
  }
  thead, th{ background: #f6f9f3 !important; color: #12222b !important; font-weight: 700 !important; }
  tr:hover td{ background: #f7fbf3 !important; }

  /* ---- text that was light-on-dark ---- */
  body, p, span, div, li, td, th, label, small, strong, b, em, i,
  h1, h2, h3, h4, h5, h6, a, button, input, select, textarea{
    color: #12222b;
  }
  .muted, .text-muted, .subtitle, .hint, .desc, small, .small{
    color: rgba(18,34,43,.62) !important;
  }

  /* ---- the neon palette is gone ---- */
  /* neon green #00ff88 -> forest */
  [style*="00ff88"], [style*="00FF88"]{
    color: #3f7a2a !important; background: #f2f8ec !important; border-color: rgba(63,122,42,.28) !important;
  }
  /* neon red #ff0048 / #ff1e5c -> forest */
  [style*="ff0048"], [style*="FF0048"], [style*="ff1e5c"], [style*="FF1E5C"]{
    color: #ffffff !important; background: #3f7a2a !important; border-color: #3f7a2a !important;
  }
  /* gold #ffd700 -> sand */
  [style*="ffd700"], [style*="FFD700"], [style*="ffd44a"]{
    color: #6b4a00 !important; background: #fdf6e6 !important; border-color: rgba(232,160,44,.30) !important;
  }
  /* grey #6a7182 / #8b8ea0 -> ink-muted */
  [style*="6a7182"], [style*="8b8ea0"]{ color: rgba(18,34,43,.62) !important; }

  /* ---- svg + icon colours follow the text colour ---- */
  svg{ color: inherit; }
  svg [stroke="#00ff88"], svg [stroke="#ff0048"]{ stroke: #3f7a2a !important; }
  svg [fill="#00ff88"], svg [fill="#ff0048"]{ fill: #3f7a2a !important; }

  /* ---- borders and dividers ---- */
  hr, .divider, .separator{ border-color: rgba(18,34,43,.10) !important; }
  *{ border-color: rgba(18,34,43,.10); }

  /* ---- shadows: none of the dark-theme glow ---- */
  [class*="glow"], [class*="shadow"]{
    box-shadow: 0 1px 2px rgba(18,34,43,.05) !important;
    text-shadow: none !important;
  }
  *{ text-shadow: none !important; }


  /* ============================================================
     7. CARD v3 — new shape, new position
        The 3px bar moves to the LEFT edge, the card gets a header row,
        a clear number line, and a wider, calmer grid.
     ============================================================ */

  .card, .stat-card, .banner-card, .carousel-card, .shop-item,
  .project-card, .asset-card, .panel, [class*="card"]{
    position: relative !important;
    display: flex !important;
    flex-direction: column !important;
    justify-content: flex-start !important;
    gap: 6px !important;
    padding: 20px 20px 18px 24px !important;   /* extra room on the left for the bar */
    background: #ffffff !important;
    background-image: none !important;
    border: 1px solid rgba(18,34,43,.09) !important;
    border-radius: 16px !important;
    box-shadow: 0 1px 2px rgba(18,34,43,.04) !important;
    overflow: hidden !important;
  }
  /* the decoration: a 4px forest bar down the LEFT edge */
  .card::before, .stat-card::before, .project-card::before,
  .asset-card::before, .panel::before, [class*="card"]::before{
    content: "" !important;
    position: absolute !important;
    left: 0 !important; top: 0 !important; bottom: 0 !important;
    width: 4px !important; height: auto !important;
    background: #3f7a2a !important;
    opacity: .85 !important;
    border-radius: 16px 0 0 16px !important;
  }

  /* a small uppercase label row, then the title, then the body */
  .card h1,.card h2,.card h3,.card h4,.card-title,[class*="card"] h3{
    font-size: 16px !important; font-weight: 700 !important;
    letter-spacing: -.015em !important; line-height: 1.25 !important;
    color: #12222b !important; margin: 0 !important;
  }
  .stat-label, .card .label, [class*="card"] .label{
    font-size: 10px !important; font-weight: 800 !important;
    letter-spacing: .14em !important; text-transform: uppercase !important;
    color: rgba(18,34,43,.45) !important;
  }
  .stat-value, .card .big, [class*="card"] .value{
    font-size: 28px !important; font-weight: 800 !important;
    letter-spacing: -.035em !important; line-height: 1.05 !important;
    color: #12222b !important; font-variant-numeric: tabular-nums !important;
  }
  .card p, .card small, [class*="card"] p{
    font-size: 13px !important; line-height: 1.6 !important;
    color: rgba(18,34,43,.62) !important; margin: 0 !important;
  }

  /* hover: the bar turns leaf-green, the card lifts 2px — nothing else moves */
  .card:hover::before, .stat-card:hover::before, .project-card:hover::before,
  .asset-card:hover::before, .panel:hover::before{
    background: #6fbf4a !important; opacity: 1 !important;
  }
  .card:hover, .stat-card:hover, .project-card:hover, .asset-card:hover{
    border-color: rgba(63,122,42,.34) !important;
    box-shadow: 0 2px 4px rgba(18,34,43,.05), 0 12px 24px -18px rgba(18,34,43,.30) !important;
  }

  /* the grid: wider gaps, even columns, everything the same height */
  .grid, .grid-2, .grid-3, .grid-4, .cards-grid, .asset-grid,
  .project-grid, .panel-grid, .dashboard-grid, [class*="grid"]{
    gap: 16px !important;
    align-items: stretch !important;
  }
  .grid, .cards-grid, .asset-grid, .project-grid, .panel-grid,
  .dashboard-grid, [class*="grid"]{
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)) !important;
  }
  .grid-2, [class*="grid-2"]{ grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)) !important; }
  .grid-3, [class*="grid-3"]{ grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)) !important; }
  .grid-4, [class*="grid-4"]{ grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)) !important; }

  @media (max-width: 900px){
    .card, .stat-card, [class*="card"]{ padding: 16px 16px 14px 20px !important; border-radius: 14px !important; }
    .card::before, .stat-card::before, [class*="card"]::before{ border-radius: 14px 0 0 14px !important; }
    .stat-value, .card .big, [class*="card"] .value{ font-size: 23px !important; }
    .grid, .grid-2, .grid-3, .grid-4, .cards-grid, .asset-grid,
    .project-grid, .panel-grid, .dashboard-grid, [class*="grid"]{
      grid-template-columns: 1fr !important; gap: 12px !important;
    }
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
