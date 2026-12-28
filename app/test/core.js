// node app/test/core.js            made-up accounts (this repository is public: never real records in here)
// TB_STATE=<trading-bot/state> node app/test/core.js   also checks the real records of this computer, nothing is written
const K = require("../core.js"), assert = require("assert"), fs = require("fs"), path = require("path");
let n = 0; const t = (name, f) => { f(); n++; console.log("ok  " + name); };
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) <= e, `${a} is not ${b}`);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = L => L[Math.floor(rnd() * L.length)];

t("average price and profit taken, with a part sold", () => {
  const L = K.lots([{ time: "1", symbol: "A", side: "buy", qty: 2, price: 10 }, { time: "2", symbol: "A", side: "buy", qty: 2, price: 14 }, { time: "3", symbol: "A", side: "sell", qty: 1, price: 15 }]);
  near(L.A.qty, 3); near(L.A.cost / L.A.qty, 12); near(L.A.sold, 3);
});
t("distance to the sale, reached = 0, no rule = none", () => {
  near(K.togo({ price: 100, sale: { at: 104 } }), 4); near(K.togo({ price: 105, sale: { at: 104 } }), 0); near(K.togo({ price: 100, sale: { at: 95, dir: "below" } }), 5); assert.strictEqual(K.togo({ price: 100 }), null);
});
t("a deposit is never profit, and the S&P 500 gets the same deposits", () => {
  const C = { SPY: { d0: 100, d1: 110, d2: 110 } }, R = K.curve({ flows: [{ date: "d1", amount: 100 }, { date: "d2", amount: 300 }], fees: [], fills: [], closes: C, days: ["d1", "d2"], base: "d0" });
  near(R[0].pct, 0); near(R[1].pct, 0); near(R[1].put, 400); near(R[0].spy, 10); near(R[1].spy, 2.5);
  near(K.today(K.cents(400), R[0], 300).usd, 0);
});
t("a missing closing price gives a gap, not an invented value", () => {
  const R = K.curve({ flows: [{ date: "d1", amount: 100 }], fees: [], fills: [{ day: "d1", symbol: "A", side: "buy", qty: 1, price: 50 }], closes: { SPY: {}, A: { d2: 60 } }, days: ["d1", "d2"], base: "d0" });
  assert.strictEqual(R[0].eq, null); near(R[1].eq, 110); assert.strictEqual(R[1].spy, null);
});
t("2,000 random accounts: lines add up to the cent, strategies add up to the account, control finds nothing", () => {
  for (let k = 0; k < 2000; k++) {
    const flows = [{ date: "01", amount: 50 + Math.round(rnd() * 90000) / 100 }], fees = [], fills = [], legs = ["a", "b", "c"].map(id => ({ id, places: 5 })), held = {}, book = {}; let cash = flows[0].amount;
    fees.push({ date: "01", usd: Math.round(cash * 1.5) / 100, desc: "conversion fee" }); cash -= fees[0].usd; legs.forEach(l => book[l.id] = { start: cash / 3, cash: cash / 3 });
    for (let i = 0; i < 40; i++) {
      const leg = pick(legs).id, s = pick(["A", "B", "C", "D"]), key = leg + "|" + s, price = 2 + rnd() * 200, h = held[key] || 0, time = String(100 + i);
      if (h && rnd() < .5) { const q = rnd() < .8 ? h : h * rnd(); fills.push({ time, day: "01", leg, symbol: s, side: "sell", qty: q, price }); held[key] = h - q; book[leg].cash += q * price; cash += q * price; }
      else { const usd = Math.min(book[leg].cash, 5 + rnd() * 30); if (usd < 1) continue; const q = usd / price; fills.push({ time, day: "01", leg, symbol: s, side: "buy", qty: q, price }); held[key] = h + q; book[leg].cash -= usd; cash -= usd; }
    }
    const L = K.lots(fills, f => f.leg + "|" + f.symbol), now = { A: 1 + rnd() * 200, B: 1 + rnd() * 200, C: 1 + rnd() * 200, D: 1 + rnd() * 200 };
    const positions = Object.entries(L).filter(([, p]) => p.qty > 1e-6).map(([key, p]) => { const [leg, symbol] = key.split("|"); return { leg, symbol, qty: p.qty, entry: p.cost / p.qty, price: now[symbol] }; });
    const account = { cash, equity: cash + positions.reduce((s, p) => s + p.qty * p.price, 0) }, M = K.money({ account, flows, fees, fills, positions });
    assert.strictEqual(M.put + M.lines.reduce((s, l) => s + l.v, 0), M.total); assert(Math.abs(M.lines.find(l => l.k === "rest").v) <= 3, "rounding " + JSON.stringify(M));
    assert.deepStrictEqual(K.check({ account, positions, fills }), []);
    const S = K.strategies({ legs, positions, fills, book }); assert(Math.abs(S.reduce((s, x) => s + x.worth, 0) - M.total) <= 4); S.forEach(x => assert(Math.abs(x.start + x.res - x.worth) <= 2, JSON.stringify(x)));
  }
});
t("the control finds a wrong number of shares and a wrong total", () => {
  const f = [{ time: "1", symbol: "A", side: "buy", qty: 2, price: 10 }];
  assert.strictEqual(K.check({ account: { cash: 0, equity: 20 }, positions: [{ symbol: "A", qty: 1, price: 10 }], fills: f }).length, 2);
});
t("today: bought today counts from the price paid, sold today counts too", () => {
  near(K.moved(2, 11, 8, [{ side: "buy", qty: 2, price: 10 }]).usd, 2);                      // yesterday's close is not ours
  near(K.moved(0, 0, 8, [{ side: "sell", qty: 3, price: 9 }]).usd, 3);
  near(K.moved(3, 12, 10, [{ side: "buy", qty: 1, price: 11 }]).usd, 5); assert.strictEqual(K.moved(1, 5, null), null);
});
t("today's change of all strategies = today's change of the account, over 500 random days", () => {
  for (let k = 0; k < 500; k++) {
    const legs = ["a", "b"].map(id => ({ id, places: 5 })), S = ["A", "B", "C"], prev = {}, now = {}, fills = [], book = { a: { start: 500, cash: 500 }, b: { start: 500, cash: 500 } }, held = {}; S.forEach(s => { prev[s] = 5 + rnd() * 50; now[s] = prev[s] * (.8 + rnd() * .4); });
    const deal = (day, i) => { const leg = pick(legs).id, s = pick(S), q = held[leg + "|" + s] || 0, price = day === "1" ? prev[s] : prev[s] * (.9 + rnd() * .2), sell = q && rnd() < .5, qty = sell ? q : 30 / price; if (!sell && book[leg].cash < 30) return; fills.push({ leg, symbol: s, side: sell ? "sell" : "buy", qty, price, day, time: day + String(100 + i) }); held[leg + "|" + s] = sell ? 0 : q + qty; book[leg].cash += (sell ? 1 : -1) * qty * price; };
    for (let i = 0; i < 12; i++) deal("1", i); const cash = book.a.cash + book.b.cash, before = cash + Object.entries(held).reduce((s, [x, q]) => s + q * prev[x.split("|")[1]], 0); for (let i = 0; i < 12; i++) deal("2", i);
    const L = K.lots(fills, f => f.leg + "|" + f.symbol), positions = Object.entries(L).filter(([, p]) => p.qty > 1e-6).map(([x, p]) => { const [leg, symbol] = x.split("|"); return { leg, symbol, qty: p.qty, entry: p.cost / p.qty, price: now[symbol], prev: prev[symbol] }; });
    const after = book.a.cash + book.b.cash + positions.reduce((s, p) => s + p.qty * p.price, 0), R = K.strategies({ legs, positions, fills, book, day: "2", prev });
    assert(Math.abs(R.reduce((s, x) => s + x.day, 0) - K.cents(after - before)) <= 2);
  }
});
t("200 whole made-up accounts: every page's figures agree with each other", () => {
  const D = require("../demo.js"); for (let k = 1; k <= 200; k++) {
    const V = K.view(D.make(k * 97, 60)), S = (L, f) => L.reduce((s, x) => s + f(x), 0); assert.deepStrictEqual(V.bad, []);
    assert.strictEqual(V.put + S(V.lines, l => l.v), V.total); assert.strictEqual(V.cash + V.inStocks, V.total);
    assert(Math.abs(S(V.stocks, x => x.worth) - V.inStocks) <= V.stocks.length); assert(Math.abs(S(V.legs, x => x.worth) - V.total) <= 6); assert(Math.abs(S(V.legs, x => x.day) - V.day.usd) <= 6, "today " + S(V.legs, x => x.day) + " " + V.day.usd);
    assert(Math.abs(S(V.legs, x => x.res) - V.lines.filter(l => /sold|open/.test(l.k)).reduce((s, l) => s + l.v, 0)) <= 8); V.points.forEach(p => assert(p.eq > 0)); near(V.points[V.points.length - 1].pct, V.pct);
    V.stocks.forEach(x => { assert(Math.abs(S(x.parts, p => p.res) - x.res) <= 3); assert(Math.abs(S(x.parts, p => p.day) - x.day) <= 3); });
  }
});
t("the calendar's days add up to the total result, also with deposits", () => {
  const D = require("../demo.js"); for (let k = 1; k <= 50; k++) { const V = K.view(D.make(k * 31, 60)), L = K.calendar(V.points); assert.strictEqual(L.reduce((s, x) => s + x.usd, 0), V.result); assert.strictEqual(L[L.length - 1].usd, V.day.usd); }
});
t("health: a silent PC is never shown as well, a failed check comes first", () => {
  const L = [{ k: "a", ok: true }, { k: "b", ok: false }], H = K.health(L, 1e6, 1e6 + 5000); assert(!H.ok && H.bad === 1 && H.list[0].k === "b"); assert(K.health([L[0]], 1e6, 1e6 + 5000).ok);
  const Q = K.health([L[0]], 1e6, 1e6 + 200000); assert(Q.quiet && !Q.ok && Q.list[0].ok === null); assert(!K.health([L[0]], 0, 1e6).ok);
});
t("in euros: lines, graph, calendar and total agree; a stable rate changes no percentage", () => {
  const D = require("../demo.js"); for (let k = 1; k <= 60; k++) { const R = D.make(k * 53, 60), V = K.view(R), E = K.euro(V, R, R.fx), L = K.calendar(E.points), a = E.points[E.points.length - 1];
    assert.strictEqual(E.put + E.lines.reduce((s, l) => s + l.v, 0), E.total); assert(Math.abs(E.lines.find(l => l.k === "rest").v) <= 5, "rounding"); assert(Math.abs(L.reduce((s, x) => s + x.usd, 0) - E.result) <= 3); assert(Math.abs(L[L.length - 1].usd - E.day.usd) <= 1); near(a.pct, E.pct, .01); near(a.eq * 100, E.total, 1); near(a.put * 100, E.put, 1);
    assert(Math.abs(E.legs.reduce((s, x) => s + x.worth, 0) - E.total) <= 6); const S = K.euro(V, R, { "2026-01-01": 1.25 }); near(S.pct, V.pct, .02); near(S.day.pct, V.day.pct, .02); near(S.spy.pct, V.spy.pct, .001); assert.strictEqual(S.lines.find(l => l.k === "fx").v, 0); near(S.total, V.total / 1.25, 1); }
  const R = D.make(7, 60); assert.strictEqual(K.euro(K.view(R), R, {}), null);                 // without a rate nothing is invented
});
t("the smooth line passes through every value and never invents a high or a low", () => {
  const cub = (a, b, c, d, u) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d;
  for (let k = 0; k < 300; k++) { const n = 1 + Math.floor(rnd() * 40), P = Array.from({ length: n }, (_, i) => [i * 7, rnd() < .1 ? 100 : rnd() * 200]), d = K.smooth(P), N = d.match(/-?[\d.]+/g).map(Number); assert(!/NaN|Infinity/.test(d)); let at = [N[0], N[1]]; near(at[1], P[0][1], .006);
    for (let i = 0; i < n - 1; i++) { const q = N.slice(2 + i * 6, 8 + i * 6), lo = Math.min(at[1], q[5]) - .02, hi = Math.max(at[1], q[5]) + .02; near(q[5], P[i + 1][1], .006); for (let u = 0; u <= 1; u += .1) { const y = cub(at[1], q[1], q[3], q[5], u); assert(y >= lo && y <= hi, "overshoot"); } at = [q[4], q[5]]; } }
  assert.strictEqual(K.smooth([]), ""); assert.strictEqual(K.smooth([[0, null]]), ""); assert.strictEqual((K.smooth([[0, 1], [1, null], [2, 3], [3, 4]]).match(/M/g) || []).length, 2); assert(/L10 50$/.test(K.smooth([[0, 9], [10, 50, 8]])));
});
t("the axis fits one value, equal values, cents and thousands", () => { [[5], [261.84, 261.84], [0, 0], [.01, .02], [12, 48213], [-3, 4], [-7.1, -7.1]].forEach(L => { const x = K.axis(L); assert(x.ticks.length >= 2 && x.ticks.length <= 6 && x.a <= Math.min(...L) + 1e-9 && x.b >= Math.max(...L) - 1e-9, JSON.stringify([L, x])); }); assert.strictEqual(K.axis([]), null); });
t("candles of 1 and 4 hours start at the opening bell and keep every high, low and close", () => {
  const bell = t => Math.floor(t / 86400) * 86400 + 14.5 * 3600, S = []; for (let d = 0; d < 3; d++) for (let i = 0; i < 390; i++) { const o = 50 + rnd() * 9, c = 50 + rnd() * 9; S.push({ time: d * 86400 + 14.5 * 3600 + i * 60, open: o, close: c, high: Math.max(o, c) + rnd(), low: Math.min(o, c) - rnd() }); }
  [[1, 390], [5, 78], [15, 26], [60, 7], [240, 2]].forEach(([m, n]) => { const C = K.candles(S, m, bell); assert.strictEqual(C.length, n * 3); C.forEach((b, i) => { assert.strictEqual((b.time - bell(b.time)) % (m * 60), 0); assert(!i || b.time > C[i - 1].time); }); near(Math.max(...C.map(b => b.high)), Math.max(...S.map(b => b.high))); near(Math.min(...C.map(b => b.low)), Math.min(...S.map(b => b.low))); near(C[n - 1].close, S[389].close); near(C[n].open, S[390].open); });
});
t("every list adds up to the figure above it, to the cent, in dollars and euros, and strategies and stocks agree", () => {
  const D = require("../demo.js"), S = (L, k) => L.reduce((s, x) => s + x[k], 0); for (let k = 1; k <= 200; k++) { const R = D.make(k * 41, 40), U = K.view(R); [U, K.euro(U, R, R.fx)].forEach(V => { const v = n => V.lines.find(l => l.k === n).v;
    assert.strictEqual(S(V.stocks, "worth"), V.inStocks); V.stocks.forEach(x => ["worth", "res", "day"].forEach(k => assert.strictEqual(S(V.parts.filter(p => p.symbol === x.symbol), k), x[k], x.symbol + " " + k))); assert.strictEqual(S(V.stocks, "res"), v("open")); assert.strictEqual(S(V.legs, "worth"), V.total); assert.strictEqual(S(V.legs, "cash"), V.cash); assert.strictEqual(S(V.legs, "res"), v("open") + v("sold")); if (V.days[1] !== null) assert.strictEqual(S(V.legs, "day"), V.days[1]); if (V.days[0] !== null) assert.strictEqual(S(V.stocks, "day"), V.days[0]); }); }
});
if (process.env.TB_STATE) t("the real records of this computer", () => {
  const S = JSON.parse(fs.readFileSync(path.join(process.env.TB_STATE, "app_stocks_live.json")));
  const fills = S.fills.map(f => ({ ...f, day: f.time.slice(0, 10) })), M = K.money({ account: S.account, flows: S.flows, fees: S.fees, fills, positions: S.positions });
  assert.deepStrictEqual(K.check({ account: S.account, positions: S.positions, fills }), []);
  assert.strictEqual(M.put + M.lines.reduce((s, l) => s + l.v, 0), M.total);
  console.log("    put in", M.put / 100, "now", M.total / 100, "result", M.result / 100, M.pct.toFixed(2) + "%", M.lines.map(l => l.k + " " + (l.v / 100).toFixed(2)).join(", "));
});
// the balance inside the days
{ const assert = require("assert"), bell = t => Math.floor(t / 86400) * 86400 + 52200, dayOf = t => new Date(t * 1000).toISOString().slice(0, 10), o = bell(Date.parse("2026-12-24T17:00:00Z") / 1000), B = (n, f) => Object.fromEntries(Array.from({ length: n }, (_, i) => [o + i * 60, f(i)]));
  assert.deepStrictEqual(["2026-12-24", "2026-12-25", "2026-11-27", "2026-12-26", "2027-07-02", "2025-07-03", "2027-01-01", "2027-01-18", "2027-03-26", "2027-06-18", "2028-04-14", "2026-12-28"].map(K.session), [12600, 0, 12600, 0, 23400, 12600, 0, 0, 0, 0, 0, 23400]);
  const x = { flows: [{ date: "2026-12-24", amount: 100 }], fees: [{ date: "2026-12-24", usd: 1 }], fills: [{ symbol: "AAA", side: "buy", qty: 2, price: 10, time: "2026-12-24T14:41:30Z" }, { symbol: "AAA", side: "sell", qty: 1, price: 15, time: "2026-12-24T15:00:00Z" }], bars: { SPY: B(390, () => 700), AAA: { [o + 11 * 60]: 11, [o + 20 * 60]: 12 } }, small: 1, bell, dayOf }, L = K.inside({ ...x, step: 1 }), at = m => L.find(p => p.t === (o + m * 60) * 1000).eq;
  assert.strictEqual(L.length, 210); assert.strictEqual(at(5), 99); assert.strictEqual(at(12), 101); assert.strictEqual(at(20), 101); assert.strictEqual(at(21), 103); assert.strictEqual(at(30), 106); assert.strictEqual(at(210), 106);      // 1 share left at 12, 94 in cash; the last known price stays; the short day ends at 13:00
  [5, 15, 60, 240].forEach(step => { const M = K.inside({ ...x, step }); assert(M.every(p => { const q = L.find(z => z.t === p.t); return q && Math.abs(q.eq - p.eq) < 1e-9; })); assert.strictEqual(M[M.length - 1].eq, 106); }); console.log("ok  the balance inside the days: every step length gives the same values"); n++; }
console.log(n + " checks passed");
