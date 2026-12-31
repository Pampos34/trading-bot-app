// The calculations of the trading app. One place for every number on both apps: no screen adds or divides by itself.
// Everything here is a pure function of the bot's records, so it can be tested without a screen (app/test/core.js).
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
    const kind = f => /conversion/i.test(f.desc || "") ? "conv" : /^(DIV|INT)/.test(f.kind || "") ? "div" : "fees", of = k => -c(sum(fees.filter(f => kind(f) === k), f => f.usd)), conv = of("conv"), trade = of("fees"), div = of("div");
    const open = c(sum(positions, p => p.qty * (p.price - p.entry))), sold = c(sum(Object.values(L), p => p.sold)), cash = c(account.cash);
    const rest = total - put - conv - trade - div - open - sold, p = v => pct(v, put);
    return { put, total, cash, inStocks: total - cash, result: total - put, pct: p(total - put), lines: [["conv", conv], ["fees", trade], ["div", div], ["sold", sold], ["open", open], ["rest", rest]].map(([k, v]) => ({ k, v, pct: p(v) })) };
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
    return { ...p, worth, res, resPct: pct(p.price - p.entry, p.entry), day: m && c(m.usd), exact: m && m.usd, dayPct: m && pct(m.usd, m.base), share: pct(worth, total), togo: togo(p) };
  }
  // sale: { at, dir } is the price of the selling rule. Reached = 0 to go, never a negative distance.
  function togo(p) { const s = p.sale; if (!s || !(s.at > 0) || !(p.price > 0)) return null; const g = s.dir === "below" ? (p.price - s.at) / p.price * 100 : (s.at - p.price) / p.price * 100; return g > 0 ? g : 0; }
  const ORDER = {
    near: (a, b) => (a.togo === null) - (b.togo === null) || (a.togo || 0) - (b.togo || 0) || b.worth - a.worth,
    result: (a, b) => b.resPct - a.resPct, size: (a, b) => b.worth - a.worth
  };

  // The money, the money put in and the S&P 500 with the same deposits, at the end of every finished day.
  // closes: { symbol: { date: price } }, days: the trading days, oldest first; base: the trading day before the first one.
  // record: { date: account at the close }, the bot's own record of a finished day; it goes before the calculation.
  // A day whose closing price is missing gives no point: a gap is honest, an invented value is not.
  function curve({ flows, fees, fills, closes, days, base, record = {}, spy = "SPY" }) {
    const out = [], S = closes[spy] || {}; let units = 0, spyOk = true, prev = base;
    days.forEach((d, i) => {
      const from = i ? days[i - 1] : "", inn = L => L.filter(x => x.date > from && x.date <= d), add = sum(inn(flows), f => f.amount);
      if (add) { if (S[prev]) units += add / S[prev]; else spyOk = false; }                 // the deposit works from that day on, like the bot's
      const F = fills.filter(f => f.day <= d), q = {}; let v = sum(flows.filter(f => f.date <= d), f => f.amount) - sum(fees.filter(f => f.date <= d), f => f.usd), ok = true;
      F.forEach(f => { q[f.symbol] = (q[f.symbol] || 0) + sgn(f) * f.qty; v -= sgn(f) * f.qty * f.price; });
      Object.entries(q).forEach(([s, n]) => { if (Math.abs(n) < 1e-6) return; const x = (closes[s] || {})[d]; if (!(x > 0)) ok = false; else v += n * x; });
      if (record[d] > 0) { v = record[d]; ok = true; }
      const put = sum(flows.filter(f => f.date <= d), f => f.amount);
      out.push({ d, from, put, add, eq: ok ? v : null, pct: ok ? pct(v - put, put) : null, spy: spyOk && S[d] ? pct(units * S[d] - put, put) : null });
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
      const M = [...P.map(p => moved(p.qty, p.price, p.prev, T[key(p)])), ...Object.keys(T).filter(k => mine(k) && !P.some(p => key(p) === k)).map(k => moved(0, 0, prev[k.split("|")[1]], T[k]))], exact = M.includes(null) ? null : sum(M, m => m.usd), from = l.places || exact === null ? worth - c(exact || 0) : c(sum(M, m => m.base)), dayUsd = exact === null ? null : c(exact), near = P.map(togo).filter(x => x !== null);
      return { ...l, n: P.length, free: Math.max(0, l.places - P.length), start, open, sold, res: open + sold, resPct: pct(open + sold, l.paid ? c(l.paid) : start), stocks, cash, worth, day: dayUsd, exact, dayPct: dayUsd === null ? null : pct(dayUsd, from), near: near.length ? Math.min(...near) : null };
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
    const C = curve({ flows: R.flows, fees: R.fees, fills: R.fills, closes: R.closes, days: R.days, base: R.base, record: R.record }), last = C[C.length - 1], since = L => L.filter(x => last && x.date > last.d), added = sum(since(R.flows), f => f.amount);
    const day = last ? today(M.total, last, added) : { usd: M.result, pct: M.pct }, legs = strategies({ legs: R.legs, positions: priced, fills: R.fills, book: R.book, day: R.day, prev: R.prev });
    // the S&P 500 at this moment, with the same deposits
    let units = 0, ok = true; R.flows.forEach(f => { const D = [R.base, ...R.days], d = D.filter(x => x < f.date).pop(), x = (R.closes.SPY || {})[d]; if (x) units += f.amount / x; else ok = false; });
    const put = M.put / 100, spy = ok && R.px.SPY ? { pct: pct(units * R.px.SPY - put, put), dayPct: R.prev.SPY ? pct(R.px.SPY - R.prev.SPY, R.prev.SPY) : null } : null;
    const points = [...C, { d: R.day, from: last ? last.d : "", now: true, put, add: added, eq: M.total / 100, pct: M.pct, spy: spy && spy.pct }];
    const whole = L => L.some(x => x.exact === null) ? null : c(sum(L, x => x.exact));
    return aligned({ ...M, cur: "$", rate: 1, day, parts, stocks, legs, days: [whole(stocks), whole(legs)], spy, points, today: T, bad: check({ account, positions: priced, fills: R.fills }) });
  }

  // Every row is rounded to a cent, so a column can miss its own sum by a cent or two. The biggest rows (never one that is finished: its result is final) take these cents: every list on the
  // screen then adds up exactly to the figure above it, and the same figure is the same on every page. A real difference is left visible.
  function fit(L, k, target) { if (target === null || L.some(x => x[k] === null)) return L; let d = target - sum(L, x => x[k]); if (!d || Math.abs(d) > L.length) return L; const big = [...L].sort((a, b) => !!a.gone - !!b.gone || Math.abs(b[k]) - Math.abs(a[k])).slice(0, Math.abs(d)); return L.map(x => big.includes(x) ? { ...x, [k]: x[k] + Math.sign(d) } : x); }
  function aligned(V) {
    const v = k => V.lines.find(l => l.k === k).v, all = (L, T) => Object.entries(T).reduce((q, [k, t]) => fit(q, k, t), L);
    const legs = all(V.legs, { worth: V.total, cash: V.cash, res: v("open") + v("sold"), day: V.days[1] });
    // one stock in one strategy is the smallest row: fitted once, and a stock's own row is the sum of these, so both pages show the same cent
    const parts = all(legs.flatMap(l => fit(V.parts.filter(p => p.leg === l.id), "worth", l.worth - l.cash)), { worth: V.inStocks, res: v("open"), day: V.days[0] });
    const stocks = V.stocks.map(s => { const P = parts.filter(p => p.symbol === s.symbol), add = k => P.some(p => p[k] === null) ? null : sum(P, p => p[k]); return { ...s, parts: P, worth: add("worth"), res: add("res"), day: add("day") }; });
    return { ...V, parts, stocks, legs };
  }

  // Every finished day and today: the result of that day in dollars and percent, without money that came in.
  function calendar(points) { return points.map((p, i) => { const q = points[i - 1]; if (p.eq === null || q && q.eq === null) return { d: p.d, usd: null, pct: null }; const from = c(q ? q.eq : 0) + c(p.add), u = c(p.eq) - from; return { d: p.d, usd: u, pct: pct(u, from) }; }); }
  // The checks of the bot, worst first. The PC itself is judged here: it can't report its own silence. now and at: milliseconds.
  function health(list, at, now, watching = true) {
    const age = at ? Math.max(0, Math.round((now - at) / 1000)) : null, quiet = age === null || age > (watching ? 180 : 3600), L = list.map(x => ({ ...x, ok: quiet ? null : x.ok })), bad = L.filter(x => x.ok === false).length;
    return { quiet, age, bad, ok: !quiet && !bad, list: L.sort((a, b) => (a.ok === false ? 0 : 1) - (b.ok === false ? 0 : 1)) };
  }

  // The same screen in euros. fx: { date: dollars for one euro }, one official rate a day; a day without one uses the last rate before it.
  // The account: every deposit at the rate of its own day, everything it is worth now at the newest rate. What the rate itself won or cost is
  // a line of its own, so the lines still add up. Strategies and stocks: today's rate for all amounts, so their percentages stay those of the trades.
  function rateAt(fx, d) { const k = Object.keys(fx).filter(x => x <= d).sort().pop(); return k ? fx[k] : null; }
  function euro(V, R, fx) {
    const r = rateAt(fx, R.day), e = v => v === null ? null : Math.round(v / r) + 0; if (!r || R.flows.some(f => !rateAt(fx, f.date))) return null;
    const total = e(V.total), cash = e(V.cash), put = c(sum(R.flows, f => f.amount / rateAt(fx, f.date))), p = v => pct(v, put), move = Math.round(sum(R.flows, f => c(f.amount) / r - c(f.amount) / rateAt(fx, f.date))) + 0, L = V.lines.filter(l => l.k !== "rest").map(l => ({ k: l.k, v: e(l.v) })); L.push({ k: "fx", v: move });
    L.push({ k: "rest", v: total - put - sum(L, l => l.v) }); let sumPut = 0;
    const points = V.points.map(q => { const k = rateAt(fx, q.d); sumPut += sum(R.flows.filter(f => f.date <= q.d && f.date > q.from), f => f.amount / rateAt(fx, f.date)); const eq = q.eq === null ? null : q.eq / k, spy = q.spy === null ? null : pct((q.spy / 100 + 1) * q.put / k - sumPut, sumPut); return { ...q, eq, put: sumPut, add: q.add ? sum(R.flows.filter(f => f.date <= q.d && f.date > q.from), f => f.amount / rateAt(fx, f.date)) : 0, pct: eq === null ? null : pct(eq - sumPut, sumPut), spy }; });
    const n = points.length, a = points[n - 1], b = points[n - 2], x = o => { const q = { ...o }; ["worth", "res", "day", "start", "open", "sold", "stocks", "cash"].forEach(k => { if (typeof q[k] === "number") q[k] = e(q[k]); }); return q; }, parts = V.parts.map(x), k1 = b && rateAt(fx, b.d);
    return aligned({ ...V, cur: "€", days: V.days.map(e), rate: r, put, total, cash, inStocks: total - cash, result: total - put, pct: p(total - put), lines: L.map(l => ({ ...l, pct: p(l.v) })), day: V.day && (b ? today(total, b, a.add) : { usd: total - put, pct: p(total - put) }), parts, points,
      stocks: V.stocks.map(q => ({ ...x(q), parts: q.parts.map(x) })), legs: V.legs.map(x), spy: V.spy && { pct: a.spy, dayPct: V.spy.dayPct === null || !k1 ? null : pct((V.spy.dayPct / 100 + 1) * k1 / r - 1, 1) } });
  }

  // A smooth line through every recorded value. It never rises above or falls below the two values it connects (monotone cubic), so it shows no
  // profit or loss that did not happen. P: [[x, y, jump]], y null = a gap; jump = the height before a deposit on that day: a straight step.
  function smooth(P) {
    const parts = []; let cur = [], out = ""; P.forEach(([x, y, jump]) => { if (y === null) { if (cur.length) parts.push(cur); cur = []; return; } if (jump !== undefined && jump !== null && cur.length) { cur.push([x, jump]); parts.push(cur); cur = []; } cur.push([x, y]); }); if (cur.length) parts.push(cur);
    const f = v => +v.toFixed(2); let end = null;
    parts.forEach(L => { const n = L.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((L[i + 1][1] - L[i][1]) / (L[i + 1][0] - L[i][0])); for (let i = 0; i < n; i++) m.push(n < 2 ? 0 : i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
      out += `${end && end[0] === L[0][0] ? "L" : "M"}${f(L[0][0])} ${f(L[0][1])}`; for (let i = 0; i < n - 1; i++) { const h = (L[i + 1][0] - L[i][0]) / 3; out += `C${f(L[i][0] + h)} ${f(L[i][1] + m[i] * h)} ${f(L[i + 1][0] - h)} ${f(L[i + 1][1] - m[i + 1] * h)} ${f(L[i + 1][0])} ${f(L[i + 1][1])}`; } end = L[n - 1]; });
    return out;
  }
  // Round numbers for the axis, always at least two apart, also when all values are the same.
  function axis(all) { let a = Math.min(...all), b = Math.max(...all); if (!all.length) return null; const least = Math.max(Math.abs(b) * .004, .02), mid = (a + b) / 2; if (b - a < least) { a = mid - least / 2; b = mid + least / 2; } const raw = (b - a) / 3, m = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map(x => x * m).find(x => x >= raw * .999); const lo = Math.floor(a / st + 1e-9), hi = Math.ceil(b / st - 1e-9); return { a: lo * st, b: hi * st, st, ticks: Array.from({ length: hi - lo + 1 }, (_, i) => (lo + i) * st) }; }

  // Candles of any length, counted from the opening bell (so 1 hour is 9:30 to 10:30, and 4 hours never mix two days).
  // L: small candles { time (seconds), open, high, low, close }, bell: time -> that day's opening in seconds.
  const bucket = (time, minutes, bell) => { const o = bell(time); return o + Math.floor((time - o) / (minutes * 60)) * minutes * 60; };
  function candles(L, minutes, bell) { const out = []; L.forEach(b => { const t = bucket(b.time, minutes, bell), q = out[out.length - 1]; if (q && q.time === t) { q.high = Math.max(q.high, b.high); q.low = Math.min(q.low, b.low); q.close = b.close; } else out.push({ ...b, time: t }); }); return out; }

  // The days of a year on which the exchange in New York stays closed. A holiday on a Sunday moves to Monday, one on a Saturday to Friday (New Year's Day then has no free day).
  const FREE = {}; function holidays(y) {
    if (FREE[y]) return FREE[y]; const iso = t => new Date(t).toISOString().slice(0, 10), at = (m, d) => Date.UTC(y, m - 1, d, 12), day = 864e5, L = [], nth = (m, w, n) => { const t = at(m, 1); return t + ((w - new Date(t).getUTCDay() + 7) % 7 + 7 * (n - 1)) * day; };
    [[1, 1], [6, 19], [7, 4], [12, 25]].forEach(([m, d]) => { const t = at(m, d), w = new Date(t).getUTCDay(); if (w === 0) L.push(t + day); else if (w === 6) { if (m > 1) L.push(t - day); } else L.push(t); });
    L.push(nth(1, 1, 3), nth(2, 1, 3), nth(9, 1, 1), nth(11, 4, 4)); { const t = at(5, 31); L.push(t - (new Date(t).getUTCDay() + 6) % 7 * day); }
    const a = y % 19, b = Math.floor(y / 100), c1 = y % 100, h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c1 >> 2) - h - c1 % 4) % 7, q = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114; L.push(at(Math.floor(q / 31), q % 31 + 1) - 2 * day);      // Good Friday
    return FREE[y] = L.map(iso);
  }
  // The exchange closes at 16:00 in New York, and at 13:00 on the day after Thanksgiving, on 24 December and on 3 July. In seconds after the opening bell, 0 on a day without trading.
  function session(d) {
    const w = new Date(d + "T12:00:00Z").getUTCDay(), md = d.slice(5), n = +d.slice(8), half = md === "12-24" && w > 0 && w < 5 || md === "07-03" && w > 0 && w < 5 || d.slice(5, 7) === "11" && w === 5 && n >= 23 && n <= 29;
    return w % 6 === 0 || holidays(+d.slice(0, 4)).includes(d) ? 0 : half ? 12600 : 23400;
  }
  // What the account was worth inside the days: cash and shares after every order, at the last price before each moment.
  // bars: { symbol: { start in seconds: price at the end of that small candle } }, small: its minutes, step: minutes between two points, SPY is the clock.
  // A stock that did not trade in between keeps its last price. Points end with the session, nights are left out.
  function inside({ flows, fees, fills, bars, small, step, bell, dayOf, from = 0 }) {
    const first = flows.map(f => f.date).sort()[0], ends = {}, out = []; if (!first) return out;
    Object.keys(bars.SPY || {}).map(Number).sort((a, b) => a - b).forEach(t => { const d = dayOf(t), o = bell(t), g = t - o, len = session(d); if (t < from || d < first || g < 0 || g >= len) return; ends[Math.min(o + (Math.floor(g / 60 / step) + 1) * step * 60, o + len)] = d; });
    const T = Object.keys(ends).map(Number).sort((a, b) => a - b), ev = []; Object.entries(bars).forEach(([s, m]) => Object.entries(m).forEach(([t, p]) => { if (s !== "SPY" || fills.some(f => f.symbol === "SPY")) ev.push([+t + small * 60, 1, s, p]); }));
    fills.forEach(f => ev.push([Date.parse(f.time) / 1000, 0, f.symbol, f])); ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const q = {}, px = {}; let i = 0, spent = 0, last = null;
    T.forEach(t => { for (; i < ev.length && ev[i][0] <= t; i++) { const [, k, s, x] = ev[i]; if (k) px[s] = x; else { q[s] = (q[s] || 0) + sgn(x) * x.qty; spent += sgn(x) * x.qty * x.price; if (!(px[s] > 0)) px[s] = x.price; } }
      const d = ends[t], put = sum(flows.filter(f => f.date <= d), f => f.amount), eq = put - sum(fees.filter(f => f.date <= d), f => f.usd) - spent + sum(Object.keys(q), s => Math.abs(q[s]) < 1e-6 ? 0 : q[s] * px[s]);
      out.push({ t: t * 1000, d, eq, put, add: last ? put - last.put : 0 }); last = out[out.length - 1]; });
    return out;
  }

  const API = { session, inside, cents: c, pct, lots, money, moved, stock, togo, ORDER, curve, today, strategies, check, calendar, health, euro, rateAt, smooth, axis, bucket, candles, view };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.CORE = API;
})(typeof window !== "undefined" ? window : globalThis);
