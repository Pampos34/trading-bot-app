// The Lab without internet: only its own pages. Results and prices are always asked for fresh (the page keeps the last ones itself).
const CACHE = "lab-v11", SHELL = ["./", "manifest.json", "icon.svg", "icon-192.png", "lab.css", "core.js", "parts.js", "views.js", "research.js", "chem.js", "pc.js", "phone.js", ...["c400", "c500", "c600", "m400", "m500"].map(f => `plex-${f}.woff2`)];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith("lab-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => { if (new URL(e.request.url).origin !== location.origin || e.request.method !== "GET") return;
  e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request.url.split(/[?#]/)[0], k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./")))); });
