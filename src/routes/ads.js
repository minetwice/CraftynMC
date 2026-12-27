const express = require("express");
const house = require("../data/ads");

const router = express.Router();

/* Monetag zones: defaults ship with the site, env can override each one. */
const INPAGE = '<script>(function(s){s.dataset.zone="12582414",s.src="https://al5sm.com/tag.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))<\/script>';
const VIGNETTE = '<script>(function(s){s.dataset.zone="11762431",s.src="https://n6wxm.com/vignette.min.js"})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")))<\/script>';
const ONCLICK = '<script src="https://quge5.com/88/tag.min.js" data-zone="328301" async data-cfasync="false"><\/script>';



/**
 * GET /api/ads — what the frontend should render.
 * ADS_OFF=1 turns every slot off, ADSENSE_CLIENT switches from house ads to a
 * real network unit. Nothing here is a popup or an interstitial by design.
 */
router.get("/api/ads", (req, res) => {
    const off = String(process.env.ADS_OFF || "").trim() === "1";
    /* the publisher id ships with the site; env can still override it */
    const client = String(process.env.ADSENSE_CLIENT || "ca-pub-5949915414960033").trim();
    const slot = String(process.env.ADSENSE_SLOT || "").trim();

    res.json({
        enabled: !off,
        adsenseClient: off ? "" : client,
        adsenseSlot: off ? "" : slot,
        house: off ? [] : house,
        /* Monetag snippets: paste the zone snippet from the Monetag dashboard
           into these env vars and the site injects it in the labelled slots */
        monetag: {
            banner: off ? "" : String(process.env.MONETAG_BANNER_SNIPPET || "").trim(),
            /* in-page push (zone 12105284) */
            inpage: off ? "" : String(process.env.MONETAG_INPAGE_SNIPPET || INPAGE).trim(),
            /* vignette banner (zone 11762431) */
            vignette: off ? "" : String(process.env.MONETAG_VIGNETTE_SNIPPET || VIGNETTE).trim(),
            /* onclick / popunder (zone 328301) — gated on the client */
            onclick: off ? "" : String(process.env.MONETAG_ONCLICK_SNIPPET || ONCLICK).trim(),
            /* Direct Link / SmartLink zone 12582405 — used behind a labelled button */
            smartlink: off ? "" : String(process.env.MONETAG_SMARTLINK_URL || "https://uplcm.com/4/12582405").trim(),
        },
        policy: {
            maxPerView: 1,
            maxInGrid: 2,
            labelled: true,
            dismissible: true,
            popups: false,
        },
    });
});

module.exports = router;
