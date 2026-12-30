// A made-up account for building and testing the screens: six strategies, sixty trading days, prices that move every second.
// Nothing in here is real. The same shape will come from the bot's records.
(function (root) {
  "use strict";
  const LEGS = [["under50", "20% under the 50-day average", "Buys one of the 500 biggest stocks when it is 20% under its 50-day average.", "Sells when it is back at that average."],
    ["owners", "Yearly profit on the owners' money", "Buys companies that earn the most each year on the money their owners put in.", "Sells those that leave the list when it chooses again."],
    ["pure", "Pure Momentum", "Buys the 5 stocks with the strongest own rise over 12 months.", "Sells those that leave the top 5 when it chooses again."],
    ["kelt10", "Below Keltner, closer band", "Buys below the lower band of 10 days.", "Sells above the middle line, or after 10 trading days."],
    ["kelt15", "Below Keltner, 15 days", "Buys below the lower band of 15 days.", "Sells above the middle line, or after 15 trading days."],
    ["deep", "Deep Keltner Dip", "Buys far below the lower band.", "Sells above the middle line."]].map(([id, name, buys, sells]) => ({ id, name, buys, sells, places: 5, dated: id === "owners" || id === "pure" }));
  const iso = d => d.toISOString().slice(0, 10);
  function make(seed = 11, count = 60) {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, norm = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.2832 * rnd()), cents = v => Math.round(v * 100) / 100;
    const all = []; for (let d = new Date("2026-12-23T12:00:00Z"); all.length < count + 1; d = new Date(+d + 864e5)) if (d.getUTCDay() % 6 && !["2026-12-25", "2027-01-01", "2027-01-18", "2027-02-15"].includes(iso(d))) all.push(iso(d));
    const base = all[0], days = all.slice(1), names = {}, vol = {}, closes = {}, bars = {}, syms = ["SPY"];
    for (let i = 0; i < 60; i++) { const x = "X" + String.fromCharCode(65 + Math.floor(i / 26), 65 + i % 26); syms.push(x); names[x] = "Example company " + (i + 1); } names.SPY = "S&P 500 fund";
    syms.forEach(x => { vol[x] = x === "SPY" ? .008 : .015 + rnd() * .02; let p = x === "SPY" ? 690 : 8 + rnd() * 150; closes[x] = {}; bars[x] = [];
      const past = []; for (let d = new Date(base + "T12:00:00Z"), n = 0; n < 200; d = new Date(+d - 864e5)) if (d.getUTCDay() % 6) { past.unshift(iso(d)); n++; }
      [...past, ...days].forEach(d => { const o = p * (1 + norm() * vol[x] * .3), c = o * (1 + norm() * vol[x] + .0004); bars[x].push({ d, o, h: Math.max(o, c) * (1 + rnd() * vol[x] * .5), l: Math.min(o, c) * (1 - rnd() * vol[x] * .5), c, v: Math.round(1e5 + rnd() * 9e5) }); closes[x][d] = p = c; }); });
    const avg = (x, i, n) => { const L = bars[x].slice(0, i + 1).slice(-n); return L.reduce((t, b) => t + b.c, 0) / L.length; };
    const flows = [], fees = [], fills = [], held = [], book = Object.fromEntries(LEGS.map(l => [l.id, { start: 0, cash: 0 }]));
    const pay = (date, amount) => { flows.push({ date, amount }); const f = cents(amount * .015); fees.push({ date, usd: f, desc: "Currency conversion fee" }); LEGS.forEach(l => { book[l.id].start += (amount - f) / 6; book[l.id].cash += (amount - f) / 6; }); };
    const deal = (day, leg, x, side, qty, price, why, n) => { const time = `${day}T${String(15 + Math.floor(n / 50)).padStart(2, "0")}:${String(n % 50 + 5).padStart(2, "0")}:${String(Math.floor(rnd() * 60)).padStart(2, "0")}Z`, last = price * (side === "buy" ? .9995 : 1.0005); fills.push({ id: "f" + fills.length, day, time, leg, symbol: x, side, qty, price, last, why }); book[leg].cash += (side === "buy" ? -1 : 1) * qty * price; };
    days.forEach((day, k) => {
      if (k === 0) pay(day, 267); if (k === 20 || k === 41) pay(day, 200); const i = bars.SPY.length - days.length + k; let n = 0;
      LEGS.forEach(l => {
        for (const h of held.filter(h => h.leg === l.id)) { const b = bars[h.symbol][i], line = avg(h.symbol, i - 1, 15) * 1.012; h.age++; const out = l.dated ? k === 21 || k === 42 ? rnd() < .5 : false : b.h > line && h.age > 1 || h.age >= 15; if (!out) continue;
          const price = l.dated || b.h <= line ? b.o : Math.max(b.o, line); deal(day, l.id, h.symbol, "sell", h.qty, price, l.dated ? "Left the list" : b.h > line ? "Rose above the middle line" : "Held for the longest time allowed", n++); held.splice(held.indexOf(h), 1); }
        while (held.filter(h => h.leg === l.id).length < 5 && (k === 0 || rnd() < .6 || l.dated)) { const free = 5 - held.filter(h => h.leg === l.id).length, usd = Math.floor(book[l.id].cash / free * 100) / 100; if (usd < 1) break;
          const own = held.filter(h => h.leg === l.id).map(h => h.symbol), x = syms.slice(1).filter(q => !own.includes(q))[Math.floor(rnd() * (59 - own.length))], price = bars[x][i].o; deal(day, l.id, x, "buy", usd / price, price, l.dated ? "Among the 5 strongest" : "Fell below the lower band", n++); held.push({ leg: l.id, symbol: x, qty: usd / price, age: 0 }); }
      });
    });
    const day = days[days.length - 1], prevDay = days[days.length - 2], px = {}, prev = {}; syms.forEach(x => { px[x] = closes[x][day]; prev[x] = closes[x][prevDay]; delete closes[x][day]; });
    const L = root.CORE.lots(fills, f => f.leg + "|" + f.symbol), end = bars.SPY.length - 1;
    const positions = held.map(h => { const p = L[h.leg + "|" + h.symbol], dated = LEGS.find(l => l.id === h.leg).dated; return { leg: h.leg, symbol: h.symbol, qty: p.qty, entry: p.cost / p.qty, sale: dated ? null : { at: avg(h.symbol, end - 1, 15) * 1.012, dir: "above" }, left: dated ? null : 15 - h.age, next: dated ? "31 March" : null }; });
    const near = LEGS.filter(l => !l.dated).flatMap(l => syms.slice(1).filter(x => !held.some(h => h.leg === l.id && h.symbol === x)).map(x => ({ leg: l.id, symbol: x, at: avg(x, end - 1, 15) * (l.id === "under50" ? .9 : .95) })).filter(b => px[b.symbol] > b.at).sort((a, b) => px[a.symbol] / a.at - px[b.symbol] / b.at).slice(0, 5));
    const health = [["alpaca", "Connection to Alpaca", "Alpaca answers"], ["prices", "Prices of your stocks", "Read 1 seconds ago"], ["market", "Prices of the whole market", "2,214 of 2,334 stocks have a price of the last minutes"], ["history", "Price history", "Complete up to the last trading day"], ["splits", "Share splits of today", "Checked, none"], ["rankings", "Monthly and weekly rankings", "Up to date"], ["figures", "Company figures", "From this week"], ["orders", "Orders", "None is stuck"], ["books", "Books against your Alpaca account", "Equal, compared 20 seconds ago"], ["places", "Six strategies in their limits", "Checked"], ["alone", "Only this bot trades", "The old bot is locked out"], ["clock", "Clock of the PC", "Exact"], ["bell", "Instant fill reports", "Connected"], ["github", "Connection to your app", "GitHub answered 3 seconds ago"], ["pc", "Test PC", "212 GB of disk and 9.4 GB of memory free"]].map(([k, name, text]) => ({ k, name, text, ok: true }));
    let e = 1.17; const fx = {}; [base, ...days].forEach(d => { fx[d] = +(e *= 1 + norm() * .004).toFixed(4); });
    const log = [["Watching all rules", 4], ["Looked at 2,334 stocks, 2,214 with a price. 3 meet a rule", 24], ["Books and Alpaca are equal", 38], ["Looked at 2,334 stocks, 2,212 with a price. 3 meet a rule", 84]].map(([text, s]) => ({ text, s }));
    const cash = LEGS.reduce((t, l) => t + book[l.id].cash, 0);
    const eqY = cash + held.reduce((t, h) => t + h.qty * prev[h.symbol], 0), eqN = cash + held.reduce((t, h) => t + h.qty * px[h.symbol], 0), curve = Array.from({ length: 60 }, (_, i) => ({ t: Date.parse(day + "T14:30:00Z") + i * 3e5, d: day, eq: eqY + (eqN - eqY) * i / 59 + Math.sin(i * .7) * eqY * .001 }));
    return { curve, fx, log, state: "watching", asked: 2334, priced: 2214, meets: 3, pricesAt: Date.now(), lookedAt: Date.now(), booksAt: Date.now() - 2e4, near, health, healthLog: [{ t: day + "T14:02:10Z", name: "GitHub", ok: true, text: "Works again" }, { t: day + "T13:58:40Z", name: "GitHub", ok: false, text: "No answer" }], at: Date.now(), example: true, results: { [positions[0].symbol]: day }, resultsWhen: { [positions[0].symbol]: "after" }, open: true, day, base, days: days.slice(0, -1), names, vol, legs: LEGS, flows, fees, fills, positions, book, cash, closes, bars, px, prev, market: syms.slice(1),
      line: (x, i) => avg(x, i - 1, 15) * 1.012, step() { this.at = this.pricesAt = Date.now(); if (Date.now() - this.lookedAt > 6e4) this.lookedAt = Date.now(); if (Date.now() - this.booksAt > 6e4) this.booksAt = Date.now(); syms.forEach(x => { if (Math.random() < .5) px[x] *= 1 + (Math.random() - .5) * vol[x] * .06; }); } };
  }
  // one-minute prices of the last ten trading days, up to the moment of the example, that end at the present price
  const MIN = {}; function minutes(R, s, bell) {
    if (!MIN[s]) { const day = Date.parse(R.day + "T12:00:00Z") / 1000, end = Math.floor(Date.parse(R.fills.reduce((m, f) => f.time > m ? f.time : m, R.day)) / 60000) + 5, L = []; let seed = s.charCodeAt(1) * 31 + s.charCodeAt(2), p = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const days = []; for (let t = day - 86400; days.length < 10; t -= 86400) if (new Date(t * 1000).getUTCDay() % 6) days.unshift(bell(t)); days.push(bell(day)); const mins = Math.max(30, Math.min(390, end - days[10] / 60));
      days.forEach((o, k) => { for (let i = 0; i < (k === days.length - 1 ? mins : 390); i++) { const open = p, close = p * (1 + (rnd() - .5) * .0022); L.push({ time: o + i * 60, open, close, high: Math.max(open, close) * (1 + rnd() * .0005), low: Math.min(open, close) * (1 - rnd() * .0005) }); p = close; } }); const f = R.px[s] / p; MIN[s] = L.map(b => ({ time: b.time, open: b.open * f, high: b.high * f, low: b.low * f, close: b.close * f })); }
    return MIN[s];
  }
  const API = { make, minutes }; if (typeof module !== "undefined" && module.exports) { root.CORE = require("./core.js"); module.exports = API; } else root.DEMO = API;
})(typeof window !== "undefined" ? window : globalThis);
