// A pretend GitHub, Alpaca and euro rate with made-up records, for the tests of the app, of the Windows program and of the Android app.
const fs = require("fs"), path = require("path");
module.exports = () => {
  const rd = n => fs.readFileSync(path.join(__dirname, "sample", n), "utf8"), two = JSON.parse(rd("two.json")), px = {}; two.strategies.forEach(x => x.hold.forEach(h => { px[h.sym] = h.price; })); px.SPY = 700;
  const G = { on: true, status: 200, two: JSON.stringify(two), cmds: [], n: 1, data: two, px };
  const OLD = { mode: "live", updated: "2026-12-30T14:50:00+00:00", account: { cash: 18.5, equity: 100.5 }, flows: [{ id: "a", date: "2026-12-29", amount: 100 }], fees: [{ id: "b", date: "2026-12-29", usd: 1.5, type: "FEE", desc: "conversion fee" }], positions: [{ symbol: "AAA", kind: "stock", qty: 3, entry: 10, price: 10, owners: ["rev62", "mom50"] }, { symbol: "BBB", kind: "stock", qty: 1, entry: 50, price: 52, owners: ["mom50"] }], fills: [{ id: "1", time: "2026-12-29T14:40:00Z", symbol: "AAA", side: "buy", qty: 3, price: 10 }, { id: "2", time: "2026-12-29T14:41:00Z", symbol: "BBB", side: "buy", qty: 1, price: 50 }], book: { rev62: { start: 49.25, cash: 29.25 }, mom50: { start: 49.25, cash: -10.75 } }, extra: { explain: { legs: { rev62: { name: "Dip Buyer", how: "Buys dips." } }, symbols: {} } }, reasons: {}, lines: ["done"] };
  // switched on, but the first opening is still to come: the bot has not read the account yet
  G.first = () => { G.fresh = true; G.two = JSON.stringify({ ...two, mode: "live", state: "closed", day: null, open: 0, close: 0, account: { equity: null, cash: null }, flows: [], curve: [], trades: [], messages: [], near: null, days: [{ day: "2026-12-29", equity: 101, before: true }], moves: two.strategies.map(x => ["2026-12-30", x.key, 18.5 / 6]), strategies: two.strategies.map(x => ({ ...x, cash: 18.5 / 6, value: 18.5 / 6, hold: [], near: null, met: null, free: x.slots })), old: [{ sym: "AAA", qty: 3, entry: 10, price: null }, { sym: "BBB", qty: 1, entry: 50, price: null }] }); G.n++; };
  // GON: bought on another day, sold today at the same price, nobody holds it any more. Its last closing price is still needed for today's change.
  const row = (id, side, t) => JSON.stringify({ id, key: "kelt1", strategy: "Below Keltner, closer band", sym: "GON", side, why: "", t, end: t, qty: 1, usd: 5, px: 5, full: true, left: null, orders: [], steps: [], ...(side === "sell" ? { profit: 0, profit_pct: 0 } : {}) }), gone = () => G.gone ? "\n" + row("2026-12-30-900", "buy", 1798642290) + "\n" + row("2026-12-31-901", "sell", 1798728870) : "";
  const files = () => ({ "two.json": G.two, "lines.json": rd("lines.json"), "trades/paper-2026-12.jsonl": rd("trades.jsonl").trimEnd() + gone() + "\n", "book.json": "{}" });
  const days = []; for (let d = new Date("2026-12-14T05:00:00Z"); d < new Date(two.day); d = new Date(+d + 864e5)) if (d.getUTCDay() % 6) days.push(d.toISOString());
  const j = (b, status = 200) => ({ status, body: typeof b === "string" ? b : JSON.stringify(b) }), bar = (s, i) => ({ t: days[i], o: px[s] || 50, h: (px[s] || 50) * 1.01, l: (px[s] || 50) * .99, c: (px[s] || 50) * (1 - (days.length - 1 - i) * .001), v: 1 });
  const CSV = "date,leg,sym,side,qty,usd\n2026-12-29,rev62,AAA,buy,2,20\n2026-12-29,mom50,AAA,buy,1,10\n2026-12-29,mom50,BBB,buy,1,50";
  G.answer = (url, method = "GET", body = null) => {      // null = no internet
    const u = new URL(url), S = (u.searchParams.get("symbols") || "").split(","); if (method === "OPTIONS") return j(""); if (!G.on) return null;
    if (u.hostname === "api.github.com") {
      if (G.status !== 200) return j({}, G.status); if (/variables/.test(url)) { if (body) G.cmds.push(JSON.parse(JSON.parse(body).value)); return j("", 204); } if (/radar/.test(url)) return j({ map: Object.keys(px).map(s => [s, 1]) });
      if (G.old) { const o = /contents\/state\/([\w.]+)/.exec(url), W = { "last_run.json": { code: 0, mode: "live" }, "app_stocks_live.json": OLD, "fills_by_strategy_live.csv": CSV }; return o && W[o[1]] ? j(W[o[1]]) : j({}, 404); }
      if (G.fresh && /contents\/state\//.test(url)) { const o = /state\/([\w.]+)/.exec(url)[1], W = { "last_run.json": { code: 0, mode: "live" }, "app_stocks_live.json": G.app || OLD, "fills_by_strategy_live.csv": CSV }; return W[o] ? j(W[o]) : j({}, 404); }
      const F = files(); if (/contents\/two\.json/.test(url)) return j(G.two); if (/git\/trees/.test(url)) return j({ tree: Object.keys(F).map(k => ({ path: k, type: "blob", sha: k === "two.json" ? "two" + G.n : k })) }); const k = decodeURIComponent(url.split("/blobs/")[1] || ""); return k ? j(F[k.startsWith("two") ? "two.json" : k]) : j({}, 404);
    }
    if (u.hostname === "paper-api.alpaca.markets") return j(Object.keys(px).map(s => ({ symbol: s, name: "Company " + s + " Common Stock" })));
    if (u.hostname === "data.alpaca.markets") {
      if (/snapshots/.test(u.pathname)) return j(Object.fromEntries(S.map(s => [s, { latestTrade: { p: (px[s] || 50) * (G.up || 1) }, dailyBar: { ...bar(s, days.length - 1), t: two.day + "T05:00:00Z" }, prevDailyBar: { ...bar(s, days.length - 1), c: (px[s] || 50) * .99 } }])));
      const tf = u.searchParams.get("timeframe") || "", from = Date.parse(u.searchParams.get("start") || 0), to = Date.parse(u.searchParams.get("end") || "2099-01-01"), wave = (s, t) => (px[s] || 50) * (1 + .01 * Math.sin(t / 9e6 + s.length));
      if (u.pathname.endsWith("/stocks/bars") && /Min/.test(tf)) { const m = parseInt(tf); return j({ bars: Object.fromEntries(S.map(s => [s, [...days, two.day + "T05:00:00Z"].flatMap(d => { const o = Date.parse(d.slice(0, 10) + "T14:30:00Z"); return Array.from({ length: 390 / m }, (_, i) => o + i * m * 6e4); }).filter(t => t >= from && t <= Math.min(to, (G.now || two.t * 1000))).map(t => ({ t: new Date(t).toISOString(), o: wave(s, t), h: wave(s, t), l: wave(s, t), c: wave(s, t) }))])) }); }
      if (u.pathname.endsWith("/stocks/bars")) return j({ bars: Object.fromEntries(S.map(s => [s, days.map((_, i) => bar(s, i))])) });
      const s = u.pathname.split("/")[3]; return j({ bars: u.searchParams.get("timeframe") === "1Day" ? days.map((_, i) => bar(s, i)).reverse() : Array.from({ length: 50 }, (_, i) => ({ ...bar(s, 0), t: new Date(two.t * 1000 - i * 6e4).toISOString(), c: px[s] })) });
    }
    if (/data\/results\.json/.test(url)) return j(G.results || { days: {} });
    return /frankfurter/.test(u.hostname) ? j({ rates: Object.fromEntries(days.map(d => [d.slice(0, 10), { USD: 1.17 }])) }) : null;
  };
  return G;
};
