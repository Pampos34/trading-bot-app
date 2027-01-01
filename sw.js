// Offline shell only; the bot's data is always fetched fresh by the page.
const CACHE = "tradebot-v36", SHELL = ["./", "./manifest.json", "./icon.svg", "./icon-192.png", "./icon-512.png", "./icon-mask.png", "./lab/fresh.js", "./lab/bell.js", ...["app.css", "charts.js", "core.js", "demo.js", "read.js", "load.js", "device.js", "solar/gl.js", "solar/surf.js", "solar/world.js", "solar/scene.js", "tones.js", "sheet.js", "sheet-phone.webp", "sheet-pc.webp", "geist.woff2", "app.js"].map(f => "./app/" + f)];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("tradebot-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.pathname.includes("/lab/") && !/\/(fresh|bell)\.js$/.test(u.pathname)) return;      // the Lab looks after its own pages
  if (u.origin !== location.origin || e.request.method !== "GET") return;      // GitHub and Alpaca calls go straight to the network
  e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then(r => {        // no-cache: a new version of the app shows at once
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request.url.split("?")[0], copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./"))));
});
// tapping a notification opens the app
self.addEventListener("notificationclick", e => { e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow("./index.html"))); });
// messages from the bot, also when the app is closed
self.addEventListener("push", e => { let m = {}; try { m = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m.title || "Helios", { body: m.body || "", icon: "icon-192.png", tag: "bot-" + Date.now() })); });
