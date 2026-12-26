/*
 * BIGGIFT service worker.
 * Keeps the app installable and gives page loads an offline fallback.
 * It never caches API calls or hashed /assets/ files (the browser and the server's
 * immutable headers already handle those), so a deploy is never held back by it.
 */
const SHELL_CACHE = "biggift-shell-v2";
const SHELL_URL = "/";
const OFFLINE_URL = "/offline.html";
const OFFLINE_STATUSES = [502, 503, 504];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll([SHELL_URL, OFFLINE_URL]))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // Only page navigations: network first, last good shell when offline.
  if (req.method !== "GET" || req.mode !== "navigate") return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(SHELL_URL, copy)).catch(() => undefined);
        }
        // Edge/proxy errors behave like an outage for the visitor.
        if (OFFLINE_STATUSES.includes(res.status)) {
          return caches
            .match(OFFLINE_URL)
            .then((offline) => offline || caches.match(SHELL_URL).then((shell) => shell || res));
        }
        return res;
      })
      .catch(() =>
        caches
          .match(OFFLINE_URL)
          .then((offline) => offline || caches.match(SHELL_URL).then((shell) => shell || Response.error()))
      )
  );
});
