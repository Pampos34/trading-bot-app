// One strategy, one live figure: the list, the ranking and the account's own page show the same number, also on the very first day. Made-up data.
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const ROOT = path.join(__dirname, ".."), fake = require("./fake.js");
const T = { html: "text/html", js: "text/javascript", css: "text/css", woff2: "font/woff2", svg: "image/svg+xml", png: "image/png", json: "application/json" };
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split("?")[0], f = path.join(ROOT, u === "/" ? "index.html" : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[f.split(".").pop()] || "text/plain" }); r.end(b); }); }).listen(0);
  const NOW = Date.parse("2027-01-13T19:00:00Z"), D = fake("live", NOW), b = await chromium.launch();
  D.shadow.rows.forEach(r => { r[8] = 0; r[9] = 0; });          // nobody has closed a day yet
  let bad = 0, n = 0;
  for (const ph of [true]) {
    const cx = await b.newContext({ viewport: ph ? { width: 412, height: 915 } : { width: 1480, height: 900 }, isMobile: ph, hasTouch: ph, screen: ph ? { width: 412, height: 915 } : { width: 1920, height: 1080 }, timezoneId: "Europe/Athens", serviceWorkers: "block" });
    await cx.route(/^https:/, r => {
      const u = new URL(r.request().url()), H = { "access-control-allow-origin": "*" }, k = (u.pathname.match(/contents\/(.+)\.json$/) || [])[1];
      if (u.hostname === "api.github.com" && k && D[k]) return r.fulfill({ status: 200, headers: H, body: JSON.stringify(D[k]) });
      r.fulfill({ status: 404, headers: H, body: "{}" });
    });
    const p = await cx.newPage(); p.on("pageerror", e => console.log("ERR", e.message)); await p.clock.install({ time: NOW });
    await p.addInitScript(() => localStorage.setItem("tb_token", "test")); await p.goto(`http://127.0.0.1:${srv.address().port}/`);
    const shot = async (n, ms = 2500) => { await p.clock.runFor(ms); await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/samefake-${ph ? "ph" : "pc"}-${n}.png` }); };
    await shot("over", 6000);
    if (ph) {
      await p.evaluate(() => PHN.show("str/rank/all")); await shot("rank");
      await p.evaluate(() => PHN.show("str/rank/fams")); await shot("fams"); await p.evaluate(() => PHN.show("str/rank/all")); await p.clock.runFor(500);
      for (const q of D.shadow.rows.filter(r => r[0] === r[1] && r[14]).slice(0, 400).filter((_, i, A) => i % Math.ceil(A.length / 8) === 0).map(r => r[0])) {
        await p.fill(".rkb input", q); await p.clock.runFor(1200);
                const t = (await p.innerText(`.rkx [data-go="uni:${q}"] .c-tot`)).split("\n")[0].trim();
        await p.click(`.rkx [data-go="uni:${q}"]`); await p.clock.runFor(2500); await p.waitForTimeout(200);
        await p.click('.sheet [data-tab="live"]'); await p.clock.runFor(1500); await p.waitForTimeout(150);
        const s = await p.innerText(".sheet .big"), ok = s.includes(t); n++; if (!ok) bad++;
        console.log(q, "list", t, "| account", s.replace(/\n/g, " "), ok ? "same" : "DIFFERENT");
                await p.click(".sheet [data-back]"); await p.clock.runFor(800); await p.waitForTimeout(350);
      }
      console.log(n, "checked,", bad, "different");
    }
    await cx.close();
  }
  await b.close(); srv.close(); process.exit(bad || n < 8 ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
