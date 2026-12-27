const express = require("express");
const house = require("../data/ads");

const router = express.Router();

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
            inpage: off ? "" : String(process.env.MONETAG_INPAGE_SNIPPET || "").trim(),
            vignette: off ? "" : String(process.env.MONETAG_VIGNETTE_SNIPPET || "").trim(),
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
