/* Monetag push notifications (zone 12582236) — keeps the PWA cache worker
   working while letting the same worker handle push events */
self.options = { "domain": "5gvci.com", "zoneId": 12582236 };
self.lary = "";
try { importScripts("https://5gvci.com/act/files/service-worker.min.js?r=sw"); } catch (e) {}

/* CraftynMC service worker: cache the shell, serve it offline. */
const CACHE = "craftyn-v1";
const SHELL = [
  "/",
  "/index.html",
  "/offline.html",
  "/css/site.css",
  "/js/app-main.js",
  "/js/scroll-fx.js",
  "/js/smooth.js",
  "/logo.png",
  "/favicon.ico",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* never cache API calls */
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin/")) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(() => caches.match("/offline.html").then((r) => r || caches.match("/index.html")))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
