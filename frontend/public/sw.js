// Service worker: app shell precache + data network-first + OSM tile cache (bounded).
const VERSION = "v18";
const SHELL = `shell-${VERSION}`, DATA = `data-${VERSION}`, TILES = "tiles-v2";
const MAX_TILES = 2500;
const SHELL_FILES = [
  "./", "index.html", "map.html", "app.css", "manifest.webmanifest", "icons/icon.svg", "images/background.jpg", "images/logo-phuong.png", "images/emblem.png",
  "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css",
  "vendor/leaflet/images/marker-icon.png", "vendor/leaflet/images/layers.png",
  "js/main.js", "js/core/config.js", "js/core/dom.js", "js/services/data-service.js",
  "js/map/map.js", "js/layers/to-dan-pho.js", "js/layers/to-dan-pho-layer.js", "js/layers/poi.js", "js/layers/poi-layer.js", "js/layers/offline-roads.js", "js/services/routing.js", "js/ui/location.js", "js/ui/navigation.js",
  "js/ui/panel.js", "js/ui/search.js",
];
const DATA_FILES = ["data/to-dan-pho.geojson", "data/tdp-extra.json", "data/thongtinphuong.json", "data/poi.geojson", "data/duong-di.json"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    await precache(await caches.open(SHELL), SHELL_FILES, { strict: true });
    await precache(await caches.open(DATA), DATA_FILES, { strict: false });
    self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (![SHELL, DATA, TILES].includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

/** A response that followed a redirect (e.g. Cloudflare /map.html -> /map) can't be served to a navigation: rebuild a clean one. */
async function clean(res) {
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}
async function precache(cache, files, { strict }) {
  await Promise.all(files.map(async (f) => {
    try { const res = await fetch(f, { cache: "reload" }); if (res.ok) await cache.put(new Request(f), await clean(res)); else if (strict) throw new Error(f + " " + res.status); }
    catch (err) { if (strict) throw err; }
  }));
}
async function trim(cacheName, max) {
  const c = await caches.open(cacheName), keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith("tile.openstreetmap.org")) {           // tiles: cache-first
    e.respondWith((async () => {
      const c = await caches.open(TILES), hit = await c.match(req); if (hit) return hit;
      try { const res = await fetch(req); if (res.ok) { c.put(req, res.clone()); trim(TILES, MAX_TILES); } return res; }
      catch { return hit || Response.error(); }
    })());
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.includes("/data/")) {                            // data: network-first, fallback cache
    e.respondWith((async () => {
      const c = await caches.open(DATA);
      try { const res = await clean(await fetch(req)); if (res.ok) c.put(req, res.clone()); return res; }
      catch { return (await c.match(req)) || Response.error(); }
    })());
    return;
  }
  e.respondWith((async () => {                                      // shell: stale-while-revalidate
    const c = await caches.open(SHELL), hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(async (res) => { if (res.type === "opaqueredirect") return res; const r = await clean(res); if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || (req.mode === "navigate" ? c.match("index.html") : Response.error());
  })());
});
