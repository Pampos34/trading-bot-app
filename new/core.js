// The calculations of the trading app. One place for every number on both apps: no screen adds or divides by itself.
// Everything here is a pure function of the bot's records, so it can be tested without a screen (new/test/core.js).
(function (root) {
  "use strict";
  const c = v => Math.round(v * 100) + 0;                 // dollars -> whole cents
  const by = (L, f) => L.reduce((m, x) => { const k = f(x); (m[k] = m[k] || []).push(x); return m; }, {});
  const sum = (L, f) => L.reduce((s, x) => s + f(x), 0);
  const sgn = f => f.side === "buy" ? 1 : -1;
  const pct = (part, whole) => whole ? part / whole * 100 : 0;

  // Shares, average price paid and profit already taken, from the orders alone. key: per stock, or per stock and strategy.
  function lots(fills, key = f => f.symbol) {
    const L = {};
    [...fills].sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0).forEach(f => {
      const k = key(f), p = L[k] = L[k] || { qty: 0, cost: 0, sold: 0 };
      if (f.side === "buy") { p.qty += f.qty; p.cost += f.qty * f.price; return; }
      const q = Math.min(f.qty, p.qty), paid = p.qty > 0 ? p.cost * q / p.qty : 0;
      p.sold += q * f.price - paid; p.qty -= q; p.cost -= paid; if (p.qty < 1e-6) p.qty = p.cost = 0;
    });
    return L;
  }

  // How the total adds up. Each line is shown in cents; what rounding leaves over is a line of its own, never hidden in another one.
  function money({ account, flows, fees, fills, positions }) {
    const put = c(sum(flows, f => f.amount)), total = c(account.equity), L = lots(fills, f => (f.leg || "") + "|" + f.symbol);      // two strategies can hold the same stock at different prices
    const conv = -c(sum(fees.filter(f => /conversion/i.test(f.desc || "")), f => f.usd)), trade = -c(sum(fees.filter(f => !/conversion/i.test(f.desc || "")), f => f.usd));
    const open = c(sum(positions, p => p.qty * (p.price - p.entry))), sold = c(sum(Object.values(L), p => p.sold)), cash = c(account.cash);
    const rest = total - put - conv - trade - open - sold, p = v => pct(v, put);
    return { put, total, cash, inStocks: total - cash, result: total - put, pct: p(total - put), lines: [["conv", conv], ["fees", trade], ["sold", sold], ["open", open], ["rest", rest]].map(([k, v]) => ({ k, v, pct: p(v) })) };
  }

  // Today's change of what is or was held: shares from before today count from yesterday's close, shares bought today from the price paid.
  // T: today's orders of this stock (and strategy). Returns null when yesterday's close is needed and missing.
  function moved(qty, price, prev, T = []) {
    const B = T.filter(f => f.side === "buy"), S = T.filter(f => f.side !== "buy"), q = L => sum(L, f => f.qty), usd = L => sum(L, f => f.qty * f.price), old = qty - q(B) + q(S);
    if (old > 1e-6 && !(prev > 0)) return null;
    const base = (old > 1e-6 ? old * prev : 0) + usd(B); return { usd: qty * price + usd(S) - base, base };
  }
  // Every stock with its result, its share of the money and its distance to the sale.
  function stock(p, total, T = []) {
    const worth = c(p.qty * p.price), res = c(p.qty * (p.price - p.entry)), m = moved(p.qty, p.price, p.prev, T);
    return { ...p, worth, res, resPct: pct(p.price - p.entry, p.entry), day: m && c(m.usd), dayPct: m && pct(m.usd, m.base), share: pct(worth, total), togo: togo(p) };
  }
  // sale: { at, dir } is the price of the selling rule. Reached = 0 to go, never a negative distance.
  function togo(p) { const s = p.sale; if (!s || !(s.at > 0) || !(p.price > 0)) return null; const g = s.dir === "below" ? (p.price - s.at) / p.price * 100 : (s.at - p.price) / p.price * 100; return g > 0 ? g : 0; }
  const ORDER = {
    near: (a, b) => (a.togo === null) - (b.togo === null) || (a.togo || 0) - (b.togo || 0) || b.worth - a.worth,
    result: (a, b) => b.resPct - a.resPct, size: (a, b) => b.worth - a.worth
  };

  // The money, the money put in and the S&P 500 with the same deposits, at the end of every finished day.
  // closes: { symbol: { date: price } }, days: the trading days, oldest first; base: the trading day before the first one.
  // A day whose closing price is missing gives no point: a gap is honest, an invented value is not.
  function curve({ flows, fees, fills, closes, days, base, spy = "SPY" }) {
    const out = [], S = closes[spy] || {}; let units = 0, spyOk = true, prev = base;
    days.forEach((d, i) => {
      const from = i ? days[i - 1] : "", inn = L => L.filter(x => x.date > from && x.date <= d), add = sum(inn(flows), f => f.amount);
      if (add) { if (S[prev]) units += add / S[prev]; else spyOk = false; }                 // the deposit works from that day on, like the bot's
      const F = fills.filter(f => f.day <= d), q = {}; let v = sum(flows.filter(f => f.date <= d), f => f.amount) - sum(fees.filter(f => f.date <= d), f => f.usd), ok = true;
      F.forEach(f => { q[f.symbol] = (q[f.symbol] || 0) + sgn(f) * f.qty; v -= sgn(f) * f.qty * f.price; });
      Object.entries(q).forEach(([s, n]) => { if (Math.abs(n) < 1e-6) return; const x = (closes[s] || {})[d]; if (!(x > 0)) ok = false; else v += n * x; });
      const put = sum(flows.filter(f => f.date <= d), f => f.amount);
      out.push({ d, put, add, eq: ok ? v : null, pct: ok ? pct(v - put, put) : null, spy: spyOk && S[d] ? pct(units * S[d] - put, put) : null });
      prev = d;
    });
    return out;
  }

  // Today = now against the last finished day, without money that came in since.
  function today(total, last, added = 0) { if (!last || last.eq === null) return null; const from = c(last.eq) + c(added); return { usd: total - from, pct: pct(total - from, from) }; }

  // Each strategy: what it was given, what it has now, its change today and how many places are free. Results use the strategy's own orders.
  // day: today's date, prev: { symbol: yesterday's close }
  function strategies({ legs, positions, fills, book, day, prev = {} }) {
    const key = f => f.leg + "|" + f.symbol, L = lots(fills, key), T = by(fills.filter(f => f.day === day), key);
    return legs.map(l => {
      const P = positions.filter(p => p.leg === l.id), mine = k => k.startsWith(l.id + "|"), open = c(sum(P, p => p.qty * (p.price - p.entry))), sold = c(sum(Object.entries(L).filter(([k]) => mine(k)), ([, p]) => p.sold)), start = c(book[l.id].start), stocks = c(sum(P, p => p.qty * p.price)), cash = c(book[l.id].cash), worth = stocks + cash;
      const M = [...P.map(p => moved(p.qty, p.price, p.prev, T[key(p)])), ...Object.keys(T).filter(k => mine(k) && !P.some(p => key(p) === k)).map(k => moved(0, 0, prev[k.split("|")[1]], T[k]))], dayUsd = M.includes(null) ? null : c(sum(M, m => m.usd)), near = P.map(togo).filter(x => x !== null);
      return { ...l, n: P.length, free: Math.max(0, l.places - P.length), start, open, sold, res: open + sold, resPct: pct(open + sold, start), stocks, cash, worth, day: dayUsd, dayPct: dayUsd === null ? null : pct(dayUsd, worth - dayUsd), near: near.length ? Math.min(...near) : null };
    });
  }

  // The app's own control: a list of everything that does not fit together. Empty = the numbers may be shown as correct.
  function check({ account, positions, fills }, tol = 0.02) {
    const bad = [], L = lots(fills), P = by(positions, p => p.symbol);
    new Set([...Object.keys(L), ...Object.keys(P)]).forEach(s => { const a = L[s] ? L[s].qty : 0, b = sum(P[s] || [], p => p.qty); if (Math.abs(a - b) > 1e-4) bad.push({ k: "shares", s, orders: a, held: b }); });
    const v = account.cash + sum(positions, p => p.qty * p.price); if (Math.abs(v - account.equity) > tol) bad.push({ k: "total", sum: v, alpaca: account.equity });
    return bad;
  }

  // Everything a screen shows, from one set of records and the prices of this moment. A stock held by two strategies is one row in `stocks`
  // and one row for each strategy in `parts`. `bad` lists what does not fit together.
  function view(R) {
    const priced = R.positions.map(p => ({ ...p, price: R.px[p.symbol], prev: R.prev[p.symbol] })), equity = R.cash + sum(priced, p => p.qty * p.price), account = { cash: R.cash, equity: R.equity === undefined ? equity : R.equity };
    const M = money({ account, flows: R.flows, fees: R.fees, fills: R.fills, positions: priced }), T = R.fills.filter(f => f.day === R.day), TP = by(T, f => f.leg + "|" + f.symbol);
    const parts = priced.map(p => stock(p, M.total, TP[p.leg + "|" + p.symbol]));
    const stocks = Object.values(by(parts, p => p.symbol)).map(L => { const qty = sum(L, p => p.qty), a = L[0], near = L.filter(p => p.togo !== null).sort((x, y) => x.togo - y.togo)[0];
      return { ...stock({ symbol: a.symbol, qty, entry: sum(L, p => p.qty * p.entry) / qty, price: a.price, prev: a.prev }, M.total, L.flatMap(p => TP[p.leg + "|" + p.symbol] || [])), legs: L.map(p => p.leg), parts: L, sale: near ? near.sale : null, togo: near ? near.togo : null, nearLeg: near ? near.leg : null, left: near ? near.left : null, next: near ? null : a.next }; });
    const C = curve({ flows: R.flows, fees: R.fees, fills: R.fills, closes: R.closes, days: R.days, base: R.base }), last = C[C.length - 1], since = L => L.filter(x => last && x.date > last.d), added = sum(since(R.flows), f => f.amount);
    const day = last ? today(M.total, last, added) : { usd: M.result, pct: M.pct }, legs = strategies({ legs: R.legs, positions: priced, fills: R.fills, book: R.book, day: R.day, prev: R.prev });
    // the S&P 500 at this moment, with the same deposits
    let units = 0, ok = true; R.flows.forEach(f => { const D = [R.base, ...R.days], d = D.filter(x => x < f.date).pop(), x = (R.closes.SPY || {})[d]; if (x) units += f.amount / x; else ok = false; });
    const put = M.put / 100, spy = ok && R.px.SPY ? { pct: pct(units * R.px.SPY - put, put), dayPct: R.prev.SPY ? pct(R.px.SPY - R.prev.SPY, R.prev.SPY) : null } : null;
    const points = [...C, { d: R.day, now: true, put, add: added, eq: M.total / 100, pct: M.pct, spy: spy && spy.pct }];
    return { ...M, day, parts, stocks, legs, spy, points, today: T, bad: check({ account, positions: priced, fills: R.fills }) };
  }

  // Every finished day and today: the result of that day in dollars and percent, without money that came in.
  function calendar(points) { return points.map((p, i) => { const q = points[i - 1]; if (p.eq === null || q && q.eq === null) return { d: p.d, usd: null, pct: null }; const from = c(q ? q.eq : 0) + c(p.add), u = c(p.eq) - from; return { d: p.d, usd: u, pct: pct(u, from) }; }); }
  // The checks of the bot, worst first. The PC itself is judged here: it can't report its own silence. now and at: milliseconds.
  function health(list, at, now, watching = true) {
    const age = at ? Math.max(0, Math.round((now - at) / 1000)) : null, quiet = age === null || age > (watching ? 180 : 3600), L = list.map(x => ({ ...x, ok: quiet ? null : x.ok })), bad = L.filter(x => x.ok === false).length;
    return { quiet, age, bad, ok: !quiet && !bad, list: L.sort((a, b) => (a.ok === false ? 0 : 1) - (b.ok === false ? 0 : 1)) };
  }

  const API = { cents: c, pct, lots, money, moved, stock, togo, ORDER, curve, today, strategies, check, calendar, health, view };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.CORE = API;
})(typeof window !== "undefined" ? window : globalThis);
