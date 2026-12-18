/* menyurat service worker - cache aset statis, jaringan utama untuk HTML/API */
const CACHE = "menyurat-v48";
const ASSETS = ["/favicon.ico", "/icon.svg", "/icon-maskable.svg", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest", "/qrcode.js", "/app.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .catch(() => new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } }))
    );
    return;
  }

  if (url.pathname === "/app.js") {
    e.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } })))
    );
    return;
  }

  if (!ASSETS.includes(url.pathname)) return;

  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          const cc = (res && res.headers.get("cache-control")) || "";
          if (res && res.ok && !cc.includes("no-store")) {
            const copy = res.clone();
            return caches.open(CACHE).then((c) => c.put(req, copy)).then(() => res, () => res);
          }
          return res;
        })
        .catch(() => hit || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } }));
      if (hit) {
        e.waitUntil(net);
        return hit;
      }
      return net;
    })
  );
});
