// Opens the real program with made-up data, visits every page, presses every button and looks for errors.
// node test/run.js [scenario] ; TB_EXE=<path to the installed program> tests that one instead
const { _electron } = require("playwright-core"), fs = require("fs"), os = require("os"), path = require("path"), make = require("./fake"), http = require("http"), after = [];
const EXE = process.env.TB_EXE, SHOT = path.join(__dirname, "..", "shots"), only = process.argv[2]; fs.mkdirSync(SHOT, { recursive: true });
const KEYS = { tb_token: "x", tb_akid: "PKTEST", tb_asec: "t", tb_ctok: "c", tb_notif: "1" }, NOW = Date.parse(process.env.TB_NOW || "2026-12-22T17:30:00Z");
const SC = [{ n: "live" }, { n: "light", light: 1 }, { n: "small", w: 1000, h: 640 }, { n: "nokeys", nokeys: 1 }, { n: "offline", offline: 1 }, { n: "first", first: 1 }].filter(s => !only || only.split(",").includes(s.n));
const BAD = /\bNaN\b|\bundefined\b|\bInfinity\b|\[object|could not be drawn|--\$|\+\$?-\$?\d|\+−/; let fails = 0; const fail = (...m) => { fails++; console.log("  ✕", ...m); };
async function boot(sc) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tb-")), F = make(NOW), errs = [];
  const app = await _electron.launch({ ...(EXE ? { executablePath: EXE, args: [] } : { args: [path.join(__dirname, ".."), ...(process.platform === "linux" ? ["--no-sandbox"] : [])] }), env: { ...process.env, TB_USERDATA: dir, TB_TEST: "1", TB_SMOKE: EXE ? "1" : "", TZ: "Europe/Athens" } });
  // every https address answers from the made-up data: nothing in this test reaches the internet
  const srv = http.createServer((q, res) => { const u = new URLSearchParams(q.url.slice(2)).get("u"), a = F.answer(u, q.method, sc); if (!a) { res.writeHead(599); return res.end(); } res.writeHead(a.status, { ...a.headers, ...(a.contentType ? { "content-type": a.contentType } : {}) }); res.end(a.body); });
  await new Promise(r => srv.listen(0, "127.0.0.1", r)); after.push(() => srv.close());
  await app.evaluate(async ({ session, net, app }, port) => { await app.whenReady(); session.defaultSession.protocol.handle("https", async q => { const r = await net.fetch(`http://127.0.0.1:${port}/?u=${encodeURIComponent(q.url)}`, { method: q.method }); return r.status === 599 ? Response.error() : r; }); }, srv.address().port);
  const watch = p => { p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/Failed to load|WebSocket|ERR_/.test(m.text()) && errs.push(m.text())); };
  const p = await app.firstWindow(); watch(p); app.on("window", watch);
  await app.evaluate(({ BrowserWindow }, s) => { const w = BrowserWindow.getAllWindows()[0]; w.setContentSize(s.w || 1480, s.h || 920); }, sc); await p.clock.install({ time: NOW }); await p.waitForFunction(() => typeof DK !== "undefined" && document.getElementById("top"));
  if (!sc.first) { const K = { ...KEYS }; if (sc.nokeys) { delete K.tb_akid; delete K.tb_asec; } if (sc.light) K.tb_theme = "light"; await p.evaluate(k => Object.entries(k).forEach(([a, b]) => DKS.setItem(a, b)), K); }
  if (sc.offline) { sc.offline = false; await p.reload(); await p.waitForTimeout(6500); sc.offline = true; }      // it was online before, so the last data is on the disk
  await p.reload(); await p.clock.install({ time: NOW }); await p.clock.resume(); await p.waitForTimeout(2500); return { app, p, F, errs, dir };
}
const go = async (p, v) => { await p.evaluate(v => go(v), v); await p.waitForTimeout(900); };
async function look(p, name, errs) {
  const t = await p.evaluate(() => ({ t: document.getElementById("desk").innerText + "\n" + document.getElementById("view").innerText + "\n" + document.getElementById("stat").innerText, w: document.documentElement.scrollWidth, vw: innerWidth, out: [...document.querySelectorAll("#desk *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && !e.closest(".bd,canvas,svg,.pn"); }).slice(0, 3).map(e => e.className + ":" + (e.innerText || "").slice(0, 30)) }));
  const m = t.t.match(new RegExp(".{0,40}(" + BAD.source + ").{0,30}")); if (m) fail(name, "bad text:", m[0]); if (t.w > t.vw + 1) fail(name, "too wide", t.w, t.vw, t.out.join(" | ")); if (t.t.trim().length < 60) fail(name, "looks empty"); if (errs.length) { fail(name, errs.splice(0).join(" | ").slice(0, 400)); } return t.t;
}
(async () => {
  for (const sc of SC) {
    console.log("—", sc.n); const { app, p, F, errs, dir } = await boot(sc), shot = n => p.screenshot({ path: path.join(SHOT, `${process.env.TB_STATE ? "real" : sc.n}-${n}.png`), scale: "css" }).catch(() => {});
    if (sc.first) { if (!(await look(p, "first", errs)).includes("Connect this PC")) fail("no welcome page"); await shot("welcome");
      const code = await p.locator(".code").innerText(), text = await p.evaluate(async c => { const old = { ...{} }; DKS.setItem("tb_akid", "PKMOVED"); DKS.setItem("tb_token", "moved"); const t = await pcPack(c); DKS.removeItem("tb_akid"); DKS.removeItem("tb_token"); return t; }, code);
      if (/PKMOVED|moved/.test(Buffer.from(text.slice(4), "base64").toString("latin1"))) fail("transfer text is readable"); if (await p.evaluate(async t => { try { await pcUnpack(t, "AAAABBBBCCCC"); return true; } catch (e) { return false; } }, text)) fail("a wrong code opened the text");
      await p.fill("#imp", "Some words " + text); await p.click("#impb"); await p.waitForFunction(() => DKS.getItem("tb_akid") === "PKMOVED", null, { timeout: 15000 }).catch(() => fail("transfer did not arrive")); await p.waitForTimeout(2000); await look(p, "after transfer", errs); await app.close(); continue; }
    const pages = process.env.TB_PAGES ? process.env.TB_PAGES.split(",") : ["home", "pos", "trades", "plan", "watch", "radar", "wl", "news", "co", "strat", "shadow", "league", "stats", "risk", "rel", "hist", "journal", "alerts", "tax", "gloss", "ctl", "set", "why", "shcmp", "bots", "sym:" + F.P[0].symbol, "sym:SPY", "sym:ZZTOP", "trade:" + "f0", "strategy:mom134", "shadow:" + F.daily[0], "shadow:" + F.intra[0]];
    for (const v of pages) { if (v.startsWith("trade:") && process.env.TB_STATE) continue; await go(p, v); await look(p, v, errs); await shot(v.replace(/[^\w]+/g, "_").slice(0, 24)); }
    if (sc.n === "live") {
      let n = 0; for (const v of ["home", "pos", "trades", "radar", "shadow", "stats", "risk", "rel", "hist", "journal", "news", "wl", "sym:" + F.P[0].symbol]) {      // every button of every page
        await go(p, v); const c = await p.locator("#desk button:visible").count(); for (let i = 0; i < Math.min(c, 45); i++) { const b = p.locator("#desk button:visible").nth(i); if (!await b.count()) break; const t = (await b.innerText().catch(() => "")) || ""; if (/PDF|table|file/i.test(t)) continue; await b.click({ timeout: 1500, force: true }).catch(() => {}); n++; await p.waitForTimeout(60); if (await p.evaluate(v => view !== v, v)) await go(p, v); await p.evaluate(() => DK.shut()); } await p.waitForTimeout(400); await look(p, v + " after buttons", errs); }
      console.log("  buttons pressed:", n);
      for (const [q, want] of [["risk", "risk"], [F.P[1].symbol, "sym:" + F.P[1].symbol], ["dip buy", "strategy:rev62"]]) { await p.keyboard.press("Control+k"); await p.keyboard.type(q); await p.waitForTimeout(150); if (q === "risk") await shot("search"); await p.keyboard.press("Enter"); await p.waitForTimeout(400); const got = await p.evaluate(() => view); if (got !== want) fail("search", q, got); }
      await p.keyboard.press("Alt+ArrowLeft"); await p.waitForTimeout(500); if (await p.evaluate(() => view) !== "sym:" + F.P[1].symbol) fail("back button", await p.evaluate(() => view)); await p.locator("#sk").click(); await shot("keys"); await p.keyboard.press("Escape");
      await p.evaluate(() => { DK.SJ("layout", [["hero", 8, 10]]); DK.edit(false); }); await go(p, "home"); await p.evaluate(() => DK.edit(true)); await p.selectOption("#wadd", "story"); await p.waitForTimeout(500); if (await p.locator(".wg .pn").count() !== 2) fail("adding a card"); await p.locator('[data-w="story"] [data-ed="x:1"]').click(); if (await p.locator(".wg .pn").count() !== 1) fail("removing a card"); await p.locator("#wdef").click(); await p.waitForTimeout(400); await shot("arrange"); await p.locator("#wok").click();
      const pdf = await p.evaluate(() => DK.report()); if (!(pdf > 5000)) fail("pdf", pdf);
      const [w] = await Promise.all([app.waitForEvent("window"), p.evaluate(() => DKB.widget(true))]); await p.waitForTimeout(2500); const wt = await w.evaluate(() => document.body.innerText); if (!/\$\d/.test(wt)) fail("small window", wt); await w.screenshot({ path: path.join(SHOT, "live-widget.png") }).catch(() => {});
      const [pop] = await Promise.all([app.waitForEvent("window"), p.evaluate(() => DKB.pop("shadow"))]); await pop.waitForTimeout(3500); const pt = await pop.evaluate(() => document.getElementById("desk").innerText); if (!/Virtual accounts/.test(pt)) fail("own window", pt.slice(0, 80)); await pop.screenshot({ path: path.join(SHOT, "live-pop.png") }).catch(() => {});
      const wall = await p.evaluate(async () => { try { await fetch("https://api.alpaca.markets/v2/account"); return "open"; } catch (e) { return "blocked"; } }); if (wall !== "blocked" || F.calls.some(c => / api\.alpaca\.markets/.test(c))) fail("the real-money address is reachable"); await p.waitForTimeout(200); errs.splice(0, 99, ...errs.filter(e => !/Content Security Policy|violates/.test(e)));
      if (await p.evaluate(() => typeof require !== "undefined" || typeof process !== "undefined")) fail("the page can reach the PC"); if (F.calls.some(c => /^(POST|DELETE|PATCH|PUT)/.test(c))) fail("a change was sent:", F.calls.filter(c => /^(POST|DELETE|PATCH|PUT)/.test(c)).join());
      if (errs.length) fail(errs.join(" | ")); const per = F.calls.filter(c => c.includes("alpaca")).length; console.log("  requests to Alpaca in the whole test:", per);
    }
    await p.waitForTimeout(600); await app.evaluate(({ app }) => app.quit()).catch(() => {}); await app.close().catch(() => {}); after.splice(0).forEach(f => f()); if (EXE && fs.existsSync(path.join(dir, "settings.bin")) && fs.readFileSync(path.join(dir, "settings.bin")).includes("PKTEST")) fail("the keys are readable on the disk"); if (!fs.existsSync(path.join(dir, "settings.bin"))) fail("settings were not saved");
  }
  console.log(fails ? `${fails} problem(s)` : "All good"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
