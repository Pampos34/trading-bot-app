// From the files of Bot 2.0 (branch bot2-live: two.json, lines.json, trades/*.jsonl) to the records that CORE.view() works with.
// Nothing is estimated: a figure that is not in the files or at Alpaca stays empty.
(function (root) {
  "use strict";
  const NY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }), nyDay = t => NY.format(new Date(t * 1000)), iso = t => new Date(t * 1000).toISOString();
  const rows = text => { const out = {}; text.split("\n").forEach(l => { if (!l.trim()) return; try { const t = JSON.parse(l); out[t.id] = t; } catch (e) {} }); return Object.values(out); };      // a half written last line is left out, a trade never counts twice
  const words = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

  // two, trades (list), lines: the bot's files. before: orders from before Bot 2.0. px, prev, closes, bars, names, fx, market: Alpaca and the euro rate.
  function records({ two, trades = [], lines = {}, before = [], px = {}, prev = {}, closes = {}, bars = {}, names = {}, fx = {}, market = [], base = null, now = Date.now() }) {
    const day = two.day || nyDay(two.t), all = {}; [...trades, ...two.trades].forEach(t => { all[t.id] = t; });
    const T = Object.values(all).filter(t => t.qty > 0).sort((a, b) => a.end - b.end), flows = two.flows.filter(f => f.money).map(f => ({ id: f.id, date: f.date, amount: f.usd })), fees = two.flows.filter(f => !f.money).map(f => ({ id: f.id, date: f.date, usd: -f.usd, kind: f.kind, desc: f.text || f.kind }));
    const fills = T.map(t => ({ id: t.id, day: nyDay(t.end), time: iso(t.end), leg: t.key, symbol: t.sym, side: t.side, qty: t.qty, price: t.usd / t.qty, last: t.at, why: t.hand ? "Sold by you" : t.why, steps: t.steps, level: t.level, hand: !!t.hand }));
    // what was bought before Bot 2.0: its own orders if they are known, otherwise the purchase that belongs to the recorded profit
    const old = before.map(f => ({ ...f, leg: "old" })), first = flows.length ? flows[0].date : day;
    const known = old.reduce((m, f) => { m[f.symbol] = (m[f.symbol] || 0) + (f.side === "buy" ? f.qty : -f.qty); return m; }, {});
    T.filter(t => t.key === "old" && t.side === "sell").forEach(t => { const have = known[t.sym] || 0, miss = t.qty - have; known[t.sym] = Math.max(0, have - t.qty); if (miss > 1e-6 && t.profit !== null && t.profit !== undefined) old.push({ id: "b" + t.id, day: first, time: first + "T14:30:00Z", leg: "old", symbol: t.sym, side: "buy", qty: miss, price: (t.usd - t.profit) / t.qty, last: null, why: "Bought before Bot 2.0", worked: true }); });
    fills.push(...old); fills.sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
    const moves = {}; (two.moves || []).forEach(([, k, usd]) => { moves[k] = (moves[k] || 0) + usd; });
    const positions = [], price = { ...px }, legs = [], book = {}, near = []; let selling = 0;
    const has = (s, p) => { if (!(price[s] > 0) && p > 0) price[s] = p; };
    two.strategies.forEach(x => {
      legs.push({ id: x.key, name: x.name, buys: x.buys, sells: x.sells, places: x.slots, dated: x.hold.some(h => h.exit.next_choice) || !x.near && !x.live }); book[x.key] = { start: moves[x.key] || 0, cash: x.cash };
      x.hold.forEach(h => { has(h.sym, h.price); selling += h.selling ? 1 : 0; positions.push({ leg: x.key, symbol: h.sym, qty: h.qty, entry: h.entry, why: h.why, since: h.day, selling: h.selling, sale: h.exit.above > 0 ? { at: h.exit.above, dir: "above" } : null, until: h.exit.last_day || null, next: h.exit.next_choice ? words(h.exit.next_choice) : null }); });
    });
    two.strategies.forEach(x => (x.near || []).forEach(([s, p, at]) => { has(s, p); near.push({ leg: x.key, symbol: s, at }); }));      // after the holdings: their prices are newer
    const left = two.old.filter(h => h.qty > 0); if (left.length || T.some(t => t.key === "old")) { legs.push({ id: "old", name: "Before Bot 2.0", buys: "nothing any more", sells: "everything it still holds", places: 0, gone: !left.length }); book.old = { start: 0, cash: 0 }; }
    left.forEach(h => { has(h.sym, h.price); positions.push({ leg: "old", symbol: h.sym, qty: h.qty, entry: h.entry, sale: null, next: null }); });
    const done = two.days.filter(d => (d.official || d.before) && d.day < day && d.equity > 0), record = Object.fromEntries(done.map(d => [d.day, d.equity])), days = [...new Set([...done.map(d => d.day), ...Object.keys(closes.SPY || {}).filter(d => d >= first && d < day)])].sort();
    const H = two.health || [], check = k => H.find(x => x.k === k) || {}, met = two.strategies.reduce((s, x) => s + (x.met || 0), 0), m = /^([\d,]+) of ([\d,]+)/.exec(check("market").text || "") || [], num = t => t ? +t.replace(/,/g, "") : null;
    return { example: false, mode: two.mode, open: !!two.open && now / 1000 >= two.open && now / 1000 < two.close, day, base, days, record, names, legs, flows, fees, fills, positions, book, cash: two.account.cash, equity: undefined, closes, bars, px: price, prev, fx, market: market.length ? market : Object.keys(price).sort(), near, lines, curve: (two.curve || []).filter(q => q[1] > 0).map(([t, eq]) => ({ t: t * 1000, eq, d: nyDay(t) })),
      opens: two.open, closes_: two.close, state: two.paused && two.state === "watching" ? "paused" : two.state, paused: two.paused, trouble: two.trouble, at: two.t * 1000, pricesAt: two.prices_at * 1000, lookedAt: two.looked_at * 1000, booksAt: check("books").t * 1000 || null, asked: num(m[2]) || two.stocks, priced: num(m[1]), meets: met, selling,
      health: H, healthLog: (two.health_log || []).map(([t, name, ok, text]) => ({ t: iso(t), name, ok, text })).reverse().slice(0, 12), log: two.log.map(([t, text]) => ({ t: t * 1000, text })).reverse().slice(0, 12), running: two.running, answers: two.answers, blocked: two.blocked, messages: two.messages || [], account: two.account };
  }
  const API = { records, rows, nyDay }; if (typeof module !== "undefined" && module.exports) module.exports = API; else root.READ = API;
})(typeof window !== "undefined" ? window : globalThis);
