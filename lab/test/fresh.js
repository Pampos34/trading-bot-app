// Both phone apps: a new version on the server must appear by itself, but not while he is using the app; and the Windows rule for installing.   node lab/test/fresh.js
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright"), ROOT = path.join(__dirname, "..", ".."), assert = require("assert"), when = require("../../desktop/lab/when.js");
assert(!when(60, true, false) && when(130, true, false) && !when(130, true, true) && when(301, true, true) && when(25, false, false) && !when(5, false, false));
const T = { html: "text/html", js: "text/javascript", css: "text/css", woff2: "font/woff2", svg: "image/svg+xml", png: "image/png", json: "application/json" };
(async () => {
  let v = 1; const srv = http.createServer((q, r) => { let u = q.url.split("?")[0]; if (u.endsWith("/")) u += "index.html"; fs.readFile(path.join(ROOT, u), (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[u.split(".").pop()] || "text/plain" }); let s = b || ""; if (u.endsWith("sw.js")) s += `\n// ${v}`; if (u.endsWith("index.html")) s = String(s).replace("<head>", `<head><meta name="v" content="${v}">`); r.end(s); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch();
  for (const at of ["/lab/", "/"]) {
    v = 1; const cx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true }), p = await cx.newPage(); let loads = 0; await cx.route(/^https:/, r => r.fulfill({ status: 404, body: "{}" })); p.on("load", () => loads++);
    await p.goto(`http://127.0.0.1:${srv.address().port}${at}`); await p.waitForFunction(() => !!navigator.serviceWorker.controller); await p.waitForTimeout(1500); assert.equal(loads, 1, at + " reloaded at the first start");
    await p.reload(); await p.waitForTimeout(500); const ver = () => p.evaluate(() => document.querySelector("meta[name=v]").content), upd = () => p.evaluate(() => navigator.serviceWorker.ready.then(r => r.update()).then(() => 1));
    await p.touchscreen.tap(200, 5); v = 2; await upd(); await p.waitForTimeout(6500); assert.equal(await ver(), "1", at + " started again under his finger");
    await p.evaluate(() => { const real = Date.now; Date.now = () => real() + 61e3; }); await p.waitForFunction(() => document.querySelector("meta[name=v]").content === "2", null, { timeout: 12000 }); console.log(at, "ok"); await cx.close();
  }
  await b.close(); srv.close();
})().catch(e => { console.error("FAILED:", e.message); process.exit(1); });
