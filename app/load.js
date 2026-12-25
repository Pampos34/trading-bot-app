// Where the records come from: the bot's files on GitHub (branch bot2-live), prices from Alpaca, the euro rate of the European Central Bank.
// The last good copy stays on the phone: the app opens with it at once and also without internet, and then says how old it is.
// Nothing here can place an order. The buttons leave a request that the bot reads, checks and answers.
(function (root) {
  "use strict";
  const LS = root.DKS || root.localStorage, PC = !!root.DKB, on = () => PC || document.visibilityState === "visible", get = k => { try { return LS.getItem(k) || ""; } catch (e) { return ""; } }, cfg = () => ({ token: get("tb_token"), repo: get("tb_repo") || "Pampos34/trading-bot", id: get("tb_akid"), sec: get("tb_asec"), ctok: get("tb_ctok") });
  const BRANCH = "bot2-live", DATA = "https://data.alpaca.markets", S = { raw: null, px: {}, prev: {}, closes: {}, bars: {}, min: {}, names: {}, fx: {}, market: [], err: "", source: "" }, NY = t => READ.nyDay(t / 1000);
  let tell = () => {}, etag = {}, lastTree = "", busy = {}, ws = null, wsOn = false, wsSyms = "", wait = 0, tries = 0;
  // ---------- the copy on this phone ----------
  const store = async (k, v) => { if (PC) return LS.setItem("dk_c_" + k, JSON.stringify(v)); try { const c = await caches.open("bot2-data"); await c.put("https://local/" + k, new Response(JSON.stringify(v))); } catch (e) {} }, load = async k => { if (PC) try { return JSON.parse(get("dk_c_" + k) || "null"); } catch (e) { return null; } try { const c = await caches.open("bot2-data"), r = await c.match("https://local/" + k); return r ? await r.json() : null; } catch (e) { return null; } };
  const once = async (k, every, f) => { const b = busy[k] = busy[k] || { at: 0, on: false }; if (b.on || Date.now() - b.at < every) return; b.on = true; try { await f(); b.at = Date.now(); } catch (e) { b.at = Date.now() - every + Math.min(every, 15000); if (k === "files" || k === "reports" && !root.LOAD.R) S.err = /fetch/i.test(e.message) ? "No internet connection" : e.message; else S.note = k + ": " + e.message; } finally { b.on = false; } };
  // ---------- GitHub ----------
  async function gh(path, opt = {}) { const c = cfg(), r = await fetch(`https://api.github.com/repos/${c.repo}/${path}`, { cache: "no-store", ...opt, headers: { Authorization: "Bearer " + c.token, Accept: "application/vnd.github+json", ...(opt.headers || {}) } }); return r; }
  async function files() {
    const r = await gh(`git/trees/${BRANCH}?recursive=1`, { headers: etag.tree ? { "If-None-Match": etag.tree } : {} }); if (r.status === 304) { S.err = ""; return; }
    if (!r.ok) throw new Error(r.status === 401 ? "The GitHub key is not valid any more" : r.status === 404 ? "Bot 2.0 has not written anything yet" : "GitHub answers " + r.status);
    const tree = (await r.json()).tree.filter(f => f.type === "blob"), old = S.raw || { sha: {}, text: {} }, now = { sha: {}, text: {} }, want = tree.filter(f => /^(two|lines)\.json$|^trades\/.+\.jsonl$/.test(f.path));
    if (!want.some(f => f.path === "two.json")) throw new Error("Bot 2.0 has not written anything yet");
    await Promise.all(want.map(async f => { now.sha[f.path] = f.sha; if (old.sha[f.path] === f.sha) { now.text[f.path] = old.text[f.path]; return; } const b = await gh("git/blobs/" + f.sha, { headers: { Accept: "application/vnd.github.raw+json" } }); if (!b.ok) throw new Error("GitHub answers " + b.status); now.text[f.path] = await b.text(); }));
    JSON.parse(now.text["two.json"]); S.raw = now; etag.tree = r.headers.get("etag") || ""; S.err = ""; store("raw", now); build();      // only a whole, readable set replaces the old one
  }
  // until Bot 2.0 is switched on: the reports of today's bot on the main branch
  async function reports(of) {
    const text = async p => { const r = await gh(`contents/state/${p}`, { headers: { Accept: "application/vnd.github.raw+json" } }); if (r.status === 404) return null; if (!r.ok) throw new Error(r.status === 401 ? "The GitHub key is not valid any more" : "GitHub answers " + r.status); return r.text(); };
    const last = await text("last_run.json"), mode = of || (last && JSON.parse(last).mode === "live" ? "live" : "paper"), [app, csv] = await Promise.all([text(`app_stocks_${mode}.json`), text(`fills_by_strategy_${mode}.csv`)]); if (!app) throw new Error("The bot has not written anything yet");
    JSON.parse(app); S.old = { app, csv: csv || "", last }; S.err = ""; store("old", S.old); build();
  }
  async function lists() {      // every stock the bot looks at, and the names of the companies
    const r = await gh("contents/state/radar.json", { headers: { Accept: "application/vnd.github.raw+json" } }); if (r.ok) { const m = (await r.json()).map || []; S.market = m.map(x => x[0]).filter(x => typeof x === "string").sort(); }
    if (hasKeys()) { const c = cfg(), a = await fetch("https://paper-api.alpaca.markets/v2/assets?status=active&asset_class=us_equity", { headers: { "APCA-API-KEY-ID": c.id, "APCA-API-SECRET-KEY": c.sec } }); if (a.ok) S.names = Object.fromEntries((await a.json()).map(x => [x.symbol, x.name.replace(/ (Common Stock|Common Shares|Ordinary Shares|Class A Common Stock|American Depositary Shares).*$/i, "")])); }
    store("lists", { market: S.market, names: S.names }); build();
  }
  // ---------- Alpaca ----------
  async function alp(path) { const c = cfg(), r = await fetch(DATA + path, { cache: "no-store", headers: { "APCA-API-KEY-ID": c.id, "APCA-API-SECRET-KEY": c.sec } }); if (!r.ok) throw new Error("Alpaca answers " + r.status); return r.json(); }
  const hasKeys = () => !!(cfg().id && cfg().sec), held = () => root.LOAD.R ? [...new Set(root.LOAD.R.positions.map(p => p.symbol))] : [], list = L => L.map(encodeURIComponent).join(",");
  function take(j, today) { Object.entries(j.snapshots || j).forEach(([s, x]) => { if (!x) return; const t = x.latestTrade && x.latestTrade.p, d = x.dailyBar, p = x.prevDailyBar; if (t > 0) S.px[s] = t; else if (d) S.px[s] = d.c; const b = [d, p].filter(Boolean).find(q => NY(Date.parse(q.t)) < today); if (b) S.prev[s] = b.c; }); }
  async function snaps(syms) { for (let i = 0; i < syms.length; i += 200) take(await alp(`/v2/stocks/snapshots?symbols=${list(syms.slice(i, i + 200))}&feed=iex`), NY(Date.now())); }
  async function daily() {      // official closing prices since the first deposit: for the S&P 500 line and yesterday's closes
    const R = root.LOAD.R; if (!R || !R.flows.length) return; const from = new Date(Date.parse(R.flows[0].date) - 8 * 864e5).toISOString().slice(0, 10), syms = [...new Set(["SPY", ...R.positions.map(p => p.symbol)])], out = {}; let tok = "";
    do { const j = await alp(`/v2/stocks/bars?symbols=${list(syms)}&timeframe=1Day&adjustment=raw&limit=10000&feed=sip&start=${from}&end=${new Date(Date.now() - 16 * 6e4).toISOString()}${tok ? "&page_token=" + encodeURIComponent(tok) : ""}`); Object.entries(j.bars || {}).forEach(([s, L]) => L.forEach(b => { (out[s] = out[s] || {})[NY(Date.parse(b.t))] = b.c; })); tok = j.next_page_token || ""; } while (tok);
    S.closes = out; store("closes", out); build();
  }
  const TF = { D: ["1Day", 1500, 3e5], "1m": ["1Min", 8, 3e4], "5m": ["5Min", 30, 6e4], "15m": ["15Min", 120, 9e4], "1h": ["30Min", 900, 12e4], "4h": ["30Min", 900, 12e4] };
  async function chart(s, tf) {      // the prices of one stock, asked for when its page is open
    if (!hasKeys()) return; const [t, days, every] = TF[tf]; await once("bars" + s + t, every, async () => { const start = new Date(Date.now() - days * 864e5).toISOString(), cut = new Date(Date.now() - 16 * 6e4).toISOString(), q = `/v2/stocks/${encodeURIComponent(s)}/bars?timeframe=${t}&adjustment=split&limit=10000&sort=desc`;
      const [a, b] = await Promise.all([alp(`${q}&start=${start}&end=${cut}&feed=sip`).then(j => j.bars || []), tf === "D" ? [] : alp(`${q}&start=${cut}&feed=iex`).then(j => j.bars || []).catch(() => [])]), m = {}; [...b, ...a].forEach(x => { m[x.t] = x; });      // the full market wins where both exist
      const L = Object.values(m).filter(x => x.o > 0 && x.h > 0 && x.l > 0 && x.c > 0).sort((x, y) => x.t < y.t ? -1 : 1); if (tf === "D") S.bars[s] = L.map(x => ({ d: NY(Date.parse(x.t)), o: x.o, h: x.h, l: x.l, c: x.c })); else S.min[s + t] = L.map(x => ({ time: Math.floor(Date.parse(x.t) / 1000), open: x.o, high: x.h, low: x.l, close: x.c })).filter(x => { const g = x.time - bell(x.time); return g >= 0 && g < 23400; });
      if (tf === "D" && root.LOAD.R) root.LOAD.R.bars = S.bars; tell("bars"); });
  }
  // the opening bell (9:30 in New York) of the day of a moment, in seconds
  const HM = new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }), BELL = {}; function bell(t) { const d = Math.floor(t / 86400); if (!BELL[d]) { const [h, m] = HM.format(new Date((d * 86400 + 57600) * 1000)).split(":").map(Number); BELL[d] = d * 86400 + 57600 - (h * 60 + m - 570) * 60; } return BELL[d]; }
  const hours = () => { const n = new Date(), p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit" }).formatToParts(n).map(x => [x.type, x.value])), t = p.hour + p.minute; return !/Sat|Sun/.test(p.weekday) && t >= "0400" && t < "2000"; };
  function stream() {      // every trade of the held stocks, the moment it happens (30 stocks at most on the free plan)
    const syms = held().slice(0, 30), key = [...syms].sort().join(); if (!hasKeys() || !syms.length || !on() || !hours()) { if (ws) { const w = ws; ws = null; wsOn = false; w.close(); } return; }
    if (ws) { if (wsOn && key !== wsSyms) { ws.send(JSON.stringify({ action: "unsubscribe", trades: wsSyms.split(",") })); ws.send(JSON.stringify({ action: "subscribe", trades: syms })); wsSyms = key; } return; } if (Date.now() < wait) return;
    const w = ws = new WebSocket("wss://stream.data.alpaca.markets/v2/iex"), c = cfg(); w.onmessage = e => { if (w !== ws) return; let L; try { L = JSON.parse(e.data); } catch (x) { return; } (Array.isArray(L) ? L : [L]).forEach(m => { if (m.T === "success" && m.msg === "connected") w.send(JSON.stringify({ action: "auth", key: c.id, secret: c.sec })); else if (m.T === "success" && m.msg === "authenticated") { wsOn = true; tries = 0; wsSyms = key; w.send(JSON.stringify({ action: "subscribe", trades: syms })); } else if (m.T === "t" && m.p > 0) { S.px[m.S] = m.p; if (root.LOAD.R) root.LOAD.R.px[m.S] = m.p; } else if (m.T === "error" && m.code !== 405) w.close(); }); };
    w.onclose = () => { if (w !== ws) return; ws = null; wsOn = false; wait = Date.now() + Math.min(6e4, 3000 * 2 ** tries++); };
  }
  // ---------- euro ----------
  async function rates() { const from = new Date(Date.parse((root.LOAD.R && root.LOAD.R.flows[0] || { date: NY(Date.now()) }).date) - 8 * 864e5).toISOString().slice(0, 10), r = await fetch(`https://api.frankfurter.dev/v1/${from}..?base=EUR&symbols=USD`); if (!r.ok) throw new Error("no euro rate"); const o = Object.fromEntries(Object.entries((await r.json()).rates).map(([d, v]) => [d, v.USD])); if (Object.keys(o).length) { S.fx = o; store("fx", o); build(); } }
  // ---------- the buttons ----------
  // They need the second GitHub key: it may only change the variables that the bot reads.
  const vars = (path, opt) => gh("actions/variables" + path, { ...opt, headers: { Authorization: "Bearer " + (cfg().ctok || cfg().token) } });
  async function setVar(name, value) { const body = JSON.stringify({ name, value }); let r = await vars("/" + name, { method: "PATCH", body }); if (r.status === 404) r = await vars("", { method: "POST", body }); if (!r.ok) throw new Error(r.status === 403 || r.status === 401 ? cfg().ctok ? "GitHub refused the key for the buttons" : "the key for the buttons is missing, in Settings" : "GitHub answers " + r.status); }
  const delVar = name => vars("/" + name, { method: "DELETE" }).catch(() => {});
  async function two() { const r = await gh(`contents/two.json?ref=${BRANCH}`, { headers: { Accept: "application/vnd.github.raw+json" } }); if (r.status === 404) return null; if (!r.ok) throw new Error(r.status === 401 ? "The GitHub key is not valid any more" : "GitHub answers " + r.status); return r.json(); }
  async function command(what, sym) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, value = JSON.stringify({ id, t: Math.floor(Date.now() / 1000), do: what, ...(sym ? { sym } : {}) });
    await setVar("BOT2_CMD", value); return id;
  }
  // ---------- together ----------
  const lastClose = (L, day) => { const d = Object.keys(L || {}).filter(x => x < day).sort().pop(); return d ? L[d] : null; };      // the official close of the day before
  function build() {
    if (!S.raw && S.old) { const R = JSON.parse(S.old.app), first = (R.flows || []).map(f => f.date).sort()[0] || "", T = NY(Date.now()), C = S.closes, days = Object.keys(C.SPY || {}).sort(); root.LOAD.R = READ.daily({ S: R, csv: S.old.csv, last: S.old.last ? JSON.parse(S.old.last) : null, px: S.px, prev: Object.fromEntries(Object.keys({ ...S.prev, ...C }).map(s => [s, lastClose(C[s], T) || S.prev[s]])), closes: C, bars: S.bars, names: S.names, market: S.market, fx: S.fx, base: days.filter(d => d < first).pop() || null }); Object.assign(root.LOAD.R, { minutes: S.min, err: S.err }); tell("records"); return; }
    if (!S.raw) return; const now = JSON.parse(S.raw.text["two.json"]), report = S.old && JSON.parse(S.old.app), { two, before, report: late } = READ.handover(now, report && report.mode === now.mode ? report : null); if (!READ.started(two)) return; const T = two.day || NY(two.t * 1000), trades = Object.entries(S.raw.text).filter(([k]) => k.startsWith("trades/" + two.mode + "-")).flatMap(([, t]) => READ.rows(t)), spy = { SPY: { ...(two.closes_spy || {}), ...(S.closes.SPY || {}) } }, C = { ...S.closes, ...spy }, days = Object.keys(C.SPY).sort(), first = (two.flows.find(f => f.money) || {}).date;
    root.LOAD.R = READ.records({ two, trades, before, report: late, lines: S.raw.text["lines.json"] ? JSON.parse(S.raw.text["lines.json"]) : {}, px: S.px, prev: Object.fromEntries([...new Set([...Object.keys(S.prev), ...Object.keys(C)])].map(s => [s, lastClose(C[s], T) || S.prev[s]]).filter(x => x[1] > 0)), closes: C, bars: S.bars, names: S.names, market: S.market, fx: S.fx, base: days.filter(d => d < first).pop() || null }); root.LOAD.R.minutes = S.min; root.LOAD.R.err = S.err; tell("records"); }
  function step() {      // once a second, only while the app is on the screen
    const R = root.LOAD.R, open = R && R.open, fast = open || R && R.daily && hours(); if (cfg().token) once("files", open ? 8000 : 60000, async () => { try { await files(); } catch (e) { if (S.raw || !/Bot 2.0/.test(e.message)) throw e; await reports(); return; } const two = JSON.parse(S.raw.text["two.json"]); if (READ.handed(two)) await once("reports", 36e5, () => reports(two.mode)); }); if (!R) return; if (cfg().token) once("lists", 432e5, lists);
    if (hasKeys() && S.all) once("market", 60000, async () => { await snaps(S.market.length ? S.market : held()); build(); }); if (!R.open !== !(Date.now() / 1000 >= R.opens && Date.now() / 1000 < R.closes_)) build();
    if (hasKeys()) { once("snap", fast ? 5000 : 60000, async () => { await snaps([...new Set([...held(), "SPY", ...R.near.map(b => b.symbol)])]); build(); }); once("daily", 36e5, daily); stream(); if (wsOn) held().forEach(s => { if (S.px[s]) R.px[s] = S.px[s]; }); } once("fx", 36e5, rates);
  }
  async function start(cb) { tell = cb; S.raw = await load("raw"); S.old = await load("old"); { const l = await load("lists"); if (l) { S.market = l.market; S.names = l.names; } } S.closes = await load("closes") || {}; S.fx = await load("fx") || {}; try { build(); } catch (e) { S.raw = S.old = null; } step(); setInterval(() => { if (on()) step(); }, 1000); }
  root.LOAD = { setVar, delVar, two, start, chart, bell, small: tf => TF[tf][0], command, cfg, hasKeys, S, R: null, again() { Object.values(busy).forEach(b => { b.at = 0; }); etag = {}; } };
})(window);
