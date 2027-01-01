// From the files of Bot 2.0 (branch bot2-live: two.json, lines.json, trades/*.jsonl) to the records that CORE.view() works with.
// Nothing is estimated: a figure that is not in the files or at Alpaca stays empty.
(function (root) {
  "use strict";
  const NY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }), nyDay = t => NY.format(new Date(t * 1000)), iso = t => new Date(t * 1000).toISOString();
  const rows = text => { const out = {}; text.split("\n").forEach(l => { if (!l.trim()) return; try { const t = JSON.parse(l); out[t.id] = t; } catch (e) {} }); return Object.values(out); };      // a half written last line is left out, a trade never counts twice
  const words = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

  // A share split: the orders before it are told in the new shares (twice as many at half the price, the same money), like the charts and the bot's books.
  // The bot does not write a split down as such, but every sale and every holding carries the price paid in today's shares: that shows it exactly.
  const ratio = r => { const up = r >= 1 ? r : 1 / r; for (let d = 1; d <= 20; d++) { const n = Math.round(up * d); if (Math.abs(n / d / up - 1) < 1e-3) return r >= 1 ? n / d : d / n; } return r; };
  function splits(fills, positions) {
    const L = {}, found = []; fills.forEach(f => { const k = f.leg + "|" + f.symbol; (L[k] = L[k] || []).push(f); });
    const held = {}; positions.forEach(p => { held[p.leg + "|" + p.symbol] = p; });
    Object.entries(L).forEach(([k, F]) => { let since = [], q = 0, cost = 0; const turn = x => { const r = ratio(x); since.forEach(f => { f.qty *= r; f.price /= r; if (f.last) f.last /= r; }); q *= r; found.push(k + " " + +r.toFixed(4)); }, odd = r => r > 0 && isFinite(r) && Math.abs(r - 1) > .02;
      F.forEach(f => { if (f.side === "buy") { q += f.qty; cost += f.qty * f.price; } else { if (q > 0 && f.paid > 0 && odd(cost / q / f.paid)) turn(cost / q / f.paid); const n = Math.min(q, f.qty); cost -= q > 0 ? cost * n / q : 0; q -= n; } since.push(f); if (q < 1e-6) { since = []; q = cost = 0; } });
      const p = held[k]; if (p && q > 0 && odd(cost / q / p.entry) && Math.abs(p.qty / q / (cost / q / p.entry) - 1) < .02) turn(cost / q / p.entry); });
    return found.join();
  }

  // two, trades (list), lines: the bot's files. before: orders from before Bot 2.0. report: the prices of the last report, only for a stock that has no other price yet. px, prev, closes, bars, names, fx, market: Alpaca and the euro rate.
  function records({ two, trades = [], lines = {}, before = [], report = {}, px = {}, prev = {}, closes = {}, bars = {}, names = {}, fx = {}, market = [], base = null, now = Date.now() }) {
    const day = two.day || nyDay(two.t), all = {}; [...trades, ...two.trades].forEach(t => { all[t.id] = t; });
    const T = Object.values(all).filter(t => t.qty > 0).sort((a, b) => a.end - b.end), flows = two.flows.filter(f => f.money).map(f => ({ id: f.id, date: f.date, amount: f.usd })), fees = two.flows.filter(f => !f.money).map(f => ({ id: f.id, date: f.date, usd: -f.usd, kind: f.kind, desc: f.text || f.kind }));
    const fills = T.map(t => ({ id: t.id, day: nyDay(t.end), time: iso(t.end), leg: t.key, symbol: t.sym, side: t.side, qty: t.qty, price: t.usd / t.qty, last: t.at, why: t.hand ? "Sold by you" : t.why, steps: t.steps, level: t.level, hand: !!t.hand, paid: t.entry && t.entry.px }));
    // an order that is still running: what it has bought or sold so far is already in the holdings, so it belongs to the orders too
    const got = /^([\d.e+-]+) at \$([\d.,]+)$/; (two.running || []).forEach(j => { if (all[j.id] || !(j.filled > 0)) return; const F = j.steps.map(([t, k, x]) => k === "filled" && got.exec(x) ? [t, +got.exec(x)[1], +got.exec(x)[2].replace(/,/g, "")] : null).filter(Boolean), q = F.reduce((s, x) => s + x[1], 0); if (!(q > 0)) return; const t = F[F.length - 1][0]; fills.push({ id: j.id, day: nyDay(t), time: iso(t), leg: j.key, symbol: j.sym, side: j.side, qty: j.filled, price: F.reduce((s, x) => s + x[1] * x[2], 0) / q, last: j.at, why: j.why, steps: j.steps, level: j.level, hand: false, running: true }); });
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
      x.hold.forEach(h => { has(h.sym, h.price); selling += h.selling ? 1 : 0; positions.push({ leg: x.key, symbol: h.sym, qty: h.qty, entry: h.entry, why: h.why, since: h.day, selling: h.selling, sale: h.exit.above > 0 ? { at: h.exit.above, dir: "above" } : h.exit.below > 0 ? { at: h.exit.below, dir: "below" } : null, until: h.exit.last_day || null, next: h.exit.next_choice ? words(h.exit.next_choice) : null }); });
    });
    two.strategies.forEach(x => (x.near || []).forEach(([s, p, at]) => { has(s, p); near.push({ leg: x.key, symbol: s, at }); }));      // after the holdings: their prices are newer
    const left = two.old.filter(h => h.qty > 0), sum = (L, f) => L.reduce((s, x) => s + f(x), 0), cost = sum(left, h => h.qty * h.entry);      // the money of a sold stock goes to the strategies, its profit too: so only the held ones count as money here, less the profit handed on
    if (left.length || T.some(t => t.key === "old")) { legs.push({ id: "old", name: "Before Bot 2.0", buys: "nothing any more", sells: left.length ? "all of it, in the first minutes after the opening" : "everything is sold", places: 0, gone: !left.length, paid: cost + sum(T.filter(t => t.key === "old" && t.side === "sell"), t => t.usd - (t.profit || 0)) }); const paid = s => (left.find(h => h.sym === s) || old.find(f => f.symbol === s && f.side === "buy") || {}), now_ = sum(fills.filter(f => f.running && f.leg === "old"), f => { const p = paid(f.symbol), e = p.entry || p.price; return e ? f.qty * (f.price - e) : 0; });
      book.old = { start: cost - now_ - sum(T.filter(t => t.key === "old" && t.side === "sell"), t => t.profit || 0), cash: 0 }; }
    left.forEach(h => { has(h.sym, h.price); has(h.sym, report[h.sym]); positions.push({ leg: "old", symbol: h.sym, qty: h.qty, entry: h.entry, sale: null, next: null, leaves: true }); });
    const done = two.days.filter(d => (d.official || d.before) && d.day < day && d.equity > 0), record = Object.fromEntries(done.map(d => [d.day, d.equity])), days = [...new Set([...done.map(d => d.day), ...Object.keys(closes.SPY || {}).filter(d => d >= first && d < day)])].sort();
    const split = splits(fills, positions);
    // The bot's books know a sale a moment before Alpaca's cash is asked again. Holdings and cash must be from the same moment, so then the cash of the books counts.
    const books = sum(two.strategies, x => x.cash), cash = Math.abs(books - two.account.cash) > .02 ? books : two.account.cash;
    const H = two.health || [], check = k => H.find(x => x.k === k) || {}, counted = two.strategies.filter(x => typeof x.met === "number"), met = counted.length ? counted.reduce((s, x) => s + x.met, 0) : null, m = /^([\d,]+) of ([\d,]+)/.exec(check("market").text || "") || [], num = t => t ? +t.replace(/,/g, "") : null;
    return { example: false, mode: two.mode, open: !!two.open && now / 1000 >= two.open && now / 1000 < two.close, day, base, days, record, names, legs, flows, fees, fills, positions, split, book, cash, equity: undefined, closes, bars, px: price, prev, fx, market: market.length ? market : Object.keys(price).sort(), near, lines, curve: (two.curve || []).filter(q => q[1] > 0).map(([t, eq]) => ({ t: t * 1000, eq, d: nyDay(t) })),
      opens: two.open, closes_: two.close, state: two.paused && two.state === "watching" ? "paused" : two.state, paused: two.paused, trouble: two.trouble, at: two.t * 1000, pricesAt: two.prices_at * 1000 || null, lookedAt: two.looked_at * 1000 || null, booksAt: check("books").ok !== null && check("books").t * 1000 || null, asked: num(m[2]) || two.stocks, priced: num(m[1]), meets: met, selling,
      health: H, healthLog: (two.health_log || []).map(([t, name, ok, text]) => ({ t: iso(t), name, ok, text })).reverse().slice(0, 12), log: two.log.map(([t, text]) => ({ t: t * 1000, text })).reverse().slice(0, 12), running: two.running, answers: two.answers, blocked: two.blocked, messages: two.messages || [], account: two.account };
  }
  // What the bot before Bot 2.0 wrote down (app: app_stocks_<account>.json): its orders, and until Bot 2.0 has read the account itself (first opening) also the deposits, the fees and the cash.
  function handover(two, app) {
    if (!app) return { two, before: [], report: {} };
    const mine = f => !f.bot || f.bot === "stocks", before = app.fills.filter(mine).map(f => ({ id: f.id, day: nyDay(Date.parse(f.time) / 1000), time: f.time, leg: "old", symbol: f.symbol, side: f.side, qty: f.qty, price: f.price, last: null, why: f.side === "buy" ? "Bought before Bot 2.0" : "Sold before Bot 2.0" }));
    const report = Object.fromEntries(app.positions.map(p => [p.symbol, p.price]));
    if (started(two)) return { two, before, report };
    const flows = [...app.flows.filter(f => f.amount).map(f => ({ id: f.id, date: f.date, usd: f.amount, money: true })), ...app.fees.map(f => ({ id: f.id, date: f.date, usd: -f.usd, money: false, kind: f.type, text: f.desc }))].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    return { two: { ...two, flows, account: { ...two.account, cash: app.account.cash } }, before, report };
  }
  const started = two => two.flows.some(f => f.money) && typeof two.account.cash === "number", handed = two => !started(two) || two.old.length > 0 || two.trades.some(t => t.key === "old");
  // Today's bot (one run a day at 16:40), until Bot 2.0 is switched on. S: app_stocks_<account>.json, csv: fills_by_strategy_<account>.csv, last: last_run.json
  function daily({ S, csv = "", last = null, px = {}, prev = {}, closes = {}, bars = {}, names = {}, fx = {}, market = [], base = null, now = Date.now() }) {
    const day = nyDay(now / 1000), [head = "", ...body] = csv.trim().split(/\r?\n/), H = head.split(","), C = body.map(l => Object.fromEntries(l.split(",").map((v, i) => [H[i], v]))), E = (S.extra || {}).explain || {}, L = E.legs || {}, owners = Object.fromEntries(S.positions.map(p => [p.symbol, p.owners || []]));
    const flows = S.flows.filter(f => f.amount).map(f => ({ id: f.id, date: f.date, amount: f.amount })), fees = S.fees.map(f => ({ id: f.id, date: f.date, usd: f.usd, kind: f.type, desc: f.desc })), fills = [];
    S.fills.filter(f => !f.bot || f.bot === "stocks").forEach(f => { const d = nyDay(Date.parse(f.time) / 1000), R = C.filter(r => r.date === d && r.sym === f.symbol && r.side === f.side), all = R.reduce((s, r) => s + +r.qty, 0), parts = all > 0 ? R.map(r => [r.leg, +r.qty / all]) : [[(owners[f.symbol] || ["none"])[0], 1]];      // one order at Alpaca, shared by the strategies that wanted it
      parts.forEach(([leg, share], i) => { const w = S.reasons && S.reasons[`${f.symbol}|${leg}|${d}`]; fills.push({ id: f.id + (i ? "-" + i : ""), day: d, time: f.time, leg, symbol: f.symbol, side: f.side, qty: f.qty * share, price: f.price, last: null, why: f.side === "buy" && w && w.why ? w.why[0] : f.side === "buy" ? "Bought by the daily run" : "Sold by the daily run" }); }); });
    fills.sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
    const has = {}; fills.forEach(f => { const k = f.leg + "|" + f.symbol; has[k] = (has[k] || 0) + (f.side === "buy" ? f.qty : -f.qty); }); const price = { ...px }, positions = [];
    S.positions.filter(p => p.kind === "stock").forEach(p => { if (!(price[p.symbol] > 0)) price[p.symbol] = p.price; const O = p.owners && p.owners.length ? p.owners : ["none"], own = O.map(l => Math.max(0, has[l + "|" + p.symbol] || 0)), sum = own.reduce((a, b) => a + b, 0);
      O.forEach((l, i) => { const x = ((E.symbols || {})[p.symbol] || []).find(q => q.leg === l) || {}; positions.push({ leg: l, symbol: p.symbol, qty: p.qty * (sum ? own[i] / sum : 1 / O.length), entry: p.entry, why: (x.why || [])[0], sale: null, next: null, plan: x.next || "" }); }); });
    const legs = Object.keys(S.book).map(k => ({ id: k, name: (L[k] || {}).name || k, buys: (L[k] || {}).how || "", sells: "", places: k === "rev62" ? 2 : 5, dated: true })); if (positions.some(p => p.leg === "none") || fills.some(f => f.leg === "none")) legs.push({ id: "none", name: "No strategy", buys: "", sells: "", places: 0, dated: true });
    const book = Object.fromEntries(legs.map(l => [l.id, S.book[l.id] ? { start: S.book[l.id].start, cash: S.book[l.id].cash } : { start: 0, cash: 0 }])), first = flows.length ? flows.map(f => f.date).sort()[0] : day, days = Object.keys(closes.SPY || {}).filter(d => d >= first && d < day).sort(), at = Date.parse(S.updated), ran = !!last && last.code === 0;
    return { example: false, daily: true, mode: S.mode, open: false, day, base, days, record: {}, names, legs, flows, fees, fills, positions, book, cash: S.account.cash, closes, bars, px: price, prev, fx, market: market.length ? market : Object.keys(price).sort(), near: [], lines: {}, curve: [], state: "daily", at, pricesAt: null, lookedAt: null, booksAt: at, asked: null, priced: null, meets: 0,
      health: [{ k: "books", name: "Books against your Alpaca account", ok: true, text: "Compared at the last run" }, { k: "run", name: "Last run", ok: last ? ran : null, text: last ? ran ? "Finished without an error" : last.reason || "Stopped with an error" : "Not known" }], healthLog: [], log: (S.lines || []).slice(-12).map(text => ({ t: at, text })), running: [], answers: [], messages: [] };
  }
  const API = { splits, records, daily, handover, started, handed, rows, nyDay }; if (typeof module !== "undefined" && module.exports) module.exports = API; else root.READ = API;
})(typeof window !== "undefined" ? window : globalThis);
