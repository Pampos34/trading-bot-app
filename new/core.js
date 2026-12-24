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
    return { put, total, cash, stocks: total - cash, result: total - put, pct: p(total - put), lines: [["conv", conv], ["fees", trade], ["sold", sold], ["open", open], ["rest", rest]].map(([k, v]) => ({ k, v, pct: p(v) })) };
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

  const API = { cents: c, pct, lots, money, moved, stock, togo, ORDER, curve, today, strategies, check };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.CORE = API;
})(typeof window !== "undefined" ? window : globalThis);
