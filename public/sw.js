// Shreddy service worker: keeps the app usable offline.
// - Pages: network first, cached copy when offline (Quick log is always cached).
// - Built JS/CSS: cache first (file names are content-hashed).
// - API calls and form posts always go to the network; offline changes are queued by the app.
const VERSION = "v1";
const PAGES = `shreddy-pages-${VERSION}`;
const STATIC = `shreddy-static-${VERSION}`;
const OFFLINE_START = "/log";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.add(OFFLINE_START))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("shreddy-") && ![PAGES, STATIC].includes(k))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const OFFLINE_HTML = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font-family:system-ui;padding:2rem"><h1>You're offline</h1><p>Open Shreddy once while online so pages are saved for offline use.</p></body>`;

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(STATIC).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.redirected && new URL(res.url).pathname.startsWith("/login")) {
            // Signed out: don't keep personal pages on this device.
            caches.delete(PAGES);
          } else if (res.ok) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(PAGES);
          return (
            (await cache.match(req, { ignoreSearch: true })) ||
            (await cache.match(OFFLINE_START)) ||
            new Response(OFFLINE_HTML, {
              headers: { "content-type": "text/html; charset=utf-8" },
            })
          );
        }),
    );
  }
});
