// LAB: what both layouts (Windows and phone) share: reading the results, live prices, all calculations, charts.
// It only reads. The results come from the research PC through the private repository (branch lab-data); prices come from Alpaca with
// the owner's paper keys. There is no code here that can send an order.
const L = (() => {
  const LS = window.DKS || localStorage, B = window.DKB || null;
  const cfg = () => ({ token: LS.getItem("tb_token") || "", repo: LS.getItem("tb_repo") || "Pampos34/trading-bot", id: LS.getItem("tb_akid") || "", sec: LS.getItem("tb_asec") || "" });
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const no = v => v === null || v === undefined || !isFinite(v), mi = t => String(t).replace("-", "−");
  const pc = (v, d = 1) => no(v) ? "–" : !+(+v).toFixed(d) ? (0).toFixed(d) + "%" : (v > 0 ? "+" : "") + mi(Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("en-US") : v.toFixed(d)) + "%";
  const p0 = v => no(v) ? "–" : pc(Math.round(v) || 0, 0), dn = v => no(v) ? "–" : mi((+v).toFixed(0)) + "%", nf = (v, d = 2) => no(v) ? "–" : mi((+(+v).toFixed(d) || 0).toFixed(d)), it = v => no(v) ? "–" : mi(Math.round(v).toLocaleString("en-US"));
  const us = (v, d = 2) => no(v) ? "–" : (v < 0 && Math.abs(v) >= .5 / 10 ** d ? "−" : "") + "$" + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }), ud = (v, d = 2) => no(v) ? "–" : (v >= .5 / 10 ** d ? "+" : "") + us(v, d);
  const cl = v => no(v) || Math.abs(v) < 5e-3 ? "" : v > 0 ? "up" : "dn", c = (v, t) => `<b class="${cl(v)}">${t}</b>`, few = (n, w) => `${it(n)} ${w}${n === 1 ? "" : "s"}`;
  const hm = t => new Date(t * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), hms = t => new Date(t * 1000).toLocaleTimeString("en-GB"), dm = d => new Date(typeof d === "string" ? d.slice(0, 10) + "T12:00Z" : d * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" }), dy = d => new Date(typeof d === "string" ? d.slice(0, 10) + "T12:00Z" : d * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const when = t => Date.now() / 1000 - t < 72000 ? hm(t) : dm(t), age = t => { const s = Date.now() / 1000 - t; return s < 90 ? `${Math.max(1, Math.round(s))} s` : s < 5400 ? `${Math.round(s / 60)} min` : s < 172800 ? `${Math.round(s / 3600)} h` : `${Math.round(s / 86400)} days`; };
  const cap = t => t ? t[0].toUpperCase() + t.slice(1) : "";

  // found strategies are named after everything that was tried on them. In lists: what it began with and how many changes followed; the page of a strategy shows the whole name
  const brief = n => cap(short(n));
  function short(n) {
    n = String(n || ""); if (n.length <= 44 || !/ · |^(Pair|Team|Bot plus) \d+: | \(child\)/.test(n)) return n; const m = /^(?:Pair|Team|Bot plus) \d+: (.*)$/.exec(n), one = s => { const [a, ...b] = s.replace(/( \(child\))+/g, "").split(" · "), P = a.split(" and "), h = a.length > 56 || m ? P[0].replace(m ? /, (500 biggest stocks|100 most traded|smaller stocks)/ : "", "") : a; return h + (!m && h !== a && P.length > 1 ? ` and ${P.length - 1} more` : "") + (b.length && !m ? `, ${b.length} ${b.length > 1 ? "changes" : "change"}` : ""); };
    if (!m) return one(n); const A = m[1].split(" + "), x = /^(\d+) more$/.exec(A[A.length - 1]), k = A.length - 1 + (x ? +x[1] - 1 : 0); return n.slice(0, n.indexOf(": ") + 2) + one(A[0]) + (k === 1 && !x ? ` and ${one(A[1])}` : k > 0 ? ` with ${k} other${k > 1 ? "s" : ""}` : "");
  }
  // the lead over the S&P 500 counts from half a hundredth of a percent, the same on every page
  const lead = v => no(v) ? null : Math.abs(v) <= .005 ? 0 : v;

  // ---------- the result files ----------
  const F = {}, at = {}, tag = {}, busy = {}, bad = {}, subs = []; let ver = 0, fault = "", calls = { github: 0, alpaca: 0 };
  const tell = k => { ver++; subs.forEach(f => f(k)); };
  const db = new Promise(ok => { try { const q = indexedDB.open("lab", 1); q.onupgradeneeded = () => q.result.createObjectStore("f"); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch (e) { ok(null); } });
  // a file and its mark at GitHub are stored together or not at all: with the mark an unchanged file costs nothing at the next start (304)
  const keep = async (k, v, mark) => { const d = await db; if (d) try { const s = d.transaction("f", "readwrite").objectStore("f"); s.put(v, k); if (mark !== undefined) s.put(mark, "tag " + k); } catch (e) {} };
  const kept = async k => { const d = await db; return d ? new Promise(ok => { const q = d.transaction("f").objectStore("f").get(k); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }) : null; };
  // of the file of Bot 2.0 only what the Lab shows: its strategies, its money by day, what it holds
  const brief2 = z => ({ t: z.t, mode: z.mode, state: z.state, trouble: z.trouble, born: z.born, paused: z.paused, account: { equity: (z.account || {}).equity, cash: (z.account || {}).cash, last_close: (z.account || {}).last_close }, strategies: (z.strategies || []).map(s => ({ id: s.id, key: s.key, name: s.name, value: s.value, realised: s.realised, hold: (s.hold || []).map(h => ({ sym: h.sym, qty: h.qty, entry: h.entry, price: h.price })) })), old: (z.old || []).map(p => p.sym), days: z.days || [], spy: z.closes_spy || {}, flows: (z.flows || []).filter(f => f.money).slice(-40).map(f => ({ date: f.date, usd: f.usd })), curve: (z.curve || []).slice(-200) });
  async function need(k, old = 600) {
    if (busy[k] || at[k] && Date.now() - at[k] < old * 1000) return F[k];
    const o = cfg(); if (!o.token) return; busy[k] = 1;
    if (F[k] === undefined) { const v = await kept(k); if (v) { F[k] = v; tag[k] ||= await kept("tag " + k); tell(k); } }
    try {
      calls.github++;
      const r = await fetch(`https://api.github.com/repos/${o.repo}/contents/${k.replace(/^(day|bot)\//, "")}.json?ref=${k.startsWith("day/") ? "lab-day" : k.startsWith("bot/") ? "bot2-live" : "lab-data"}`, { headers: { Authorization: `Bearer ${o.token}`, Accept: "application/vnd.github.raw+json", ...(tag[k] ? { "If-None-Match": tag[k] } : {}) }, cache: "no-store" });
      if (r.status === 304) { at[k] = Date.now(); fault = ""; }
      else if (r.ok) { F[k] = k === "bot/two" ? brief2(await r.json()) : await r.json(); tag[k] = r.headers.get("etag"); at[k] = Date.now(); bad[k] = 0; fault = ""; keep(k, F[k], tag[k]); tell(k); }
      else { at[k] = Date.now() - old * 1000 + 45000; bad[k] = r.status; if (r.status === 404) { if (k === "universe" || k === "shadow") fault = "wait"; if (k === "day/day") at[k] = Date.now() + 6e4; if (k.startsWith("memory/")) at[k] = Date.now() - old * 1000 + 9e5; } else fault = r.status === 401 || r.status === 403 ? "token" : "github"; tell(k); }
    } catch (e) { at[k] = Date.now() - old * 1000 + 30000; bad[k] = 1; fault = "net"; tell(k); }
    busy[k] = 0; return F[k];
  }
  // a file that is read once and not kept as a whole: the caller takes out what it needs
  async function once(k) { const o = cfg(); calls.github++; const r = await fetch(`https://api.github.com/repos/${o.repo}/contents/${k}.json?ref=lab-data`, { headers: { Authorization: `Bearer ${o.token}`, Accept: "application/vnd.github.raw+json" }, cache: "no-store" }); if (!r.ok) throw new Error("GitHub answered " + r.status); return r.json(); }
  const pull = () => { need("shadow", open() ? 60 : 240); need("universe", 900); need("equity", 900); need("status", 60); need("board", 480); need("fair", 900); need("day/day", hot() ? 4 : 120); need("god", 300); };
  // the day trading page wants its news at once: an unchanged file costs nothing at GitHub (304)
  let hotAt = 0; const hot = () => Date.now() - hotAt < 3000 && open(); setInterval(() => { if (!quiet() && hot()) need("day/day", 2); }, 2500);

  // ---------- live prices ----------
  const P = {}; let liveAt = 0, liveErr = "", fast = [];
  const quiet = () => document.hidden, open = () => { const k = F.shadow && F.shadow.clock; if (!k) return nyOpen(); const n = Date.now(), a = Date.parse(k.next_open), z = Date.parse(k.next_close); return k.open ? n < z : n >= a && n < a + 6.5 * 36e5; };
  function nyOpen() { const d = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" })), m = d.getHours() * 60 + d.getMinutes(); return d.getDay() % 6 !== 0 && m >= 570 && m < 960; }
  async function ask(path) { const o = cfg(); calls.alpaca++; const r = await fetch(path, { headers: { "APCA-API-KEY-ID": o.id, "APCA-API-SECRET-KEY": o.sec }, cache: "no-store" }); if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? "Alpaca did not accept the paper keys" : "Alpaca answered " + r.status); return r.json(); }
  async function prices(S) { S = [...new Set(S)].sort(); for (let i = 0; i < S.length; i += 400) { const j = await ask(`https://data.alpaca.markets/v2/stocks/trades/latest?feed=iex&symbols=${S.slice(i, i + 400).join(",")}`); for (const [s, t] of Object.entries(j.trades || {})) if (t && t.p > 0) P[s] = t.p; } liveAt = Date.now(); liveErr = ""; ver++; }
  const keys = () => cfg().id.startsWith("PK") && cfg().sec;
  let wide = 0, near = 0, run = 0;
  async function tick() {      // all held stocks every 15 seconds, the ones on the screen every 2
    if (run || quiet() || !keys() || !open() || !F.shadow) return; run = 1; const n = Date.now();
    try { if (n - wide > 15000) { wide = n; near = n; await prices(["SPY", ...F.shadow.rows.flatMap(r => r[15].map(p => p[0])), ...(hot() ? fast : [])]); } else if (fast.length && n - near > 2000) { near = n; await prices(fast.slice(0, hot() ? 400 : 60)); } } catch (e) { liveErr = e.message; wide = Date.now() + 15000; }
    run = 0;
  }
  let acc0 = null, accAt = 0; async function real() { if (!keys() || Date.now() - accAt < (open() ? 20000 : 6e5)) return acc0; accAt = Date.now(); try { const a = await ask("https://paper-api.alpaca.markets/v2/account"); acc0 = { v: +a.equity, d: +a.equity - +a.last_equity, p: 100 * (a.equity / a.last_equity - 1) }; ver++; } catch (e) {} return acc0; }

  // ---------- the model ----------
  let M = null, mv = -1; const px = s => P[s] || (F.shadow && F.shadow.marks[s] ? F.shadow.marks[s][0] : 0), px0 = s => F.shadow && F.shadow.marks[s] ? F.shadow.marks[s][1] : 0;
  const STAT = { pending: ["Research pending", 0], check: ["Requires investigation", 0], unit: ["Unit tests passed", 1], math: ["Mathematics verified", 2], code: ["Original program", 2], history: ["Past tests verified", 3], shadow: ["Live fills verified", 4], full: ["Fully verified", 5] };
  function one(r) {
    const pos = r[15].map(([s, q, paid, day, stop]) => { const x = px(s) || paid; return { s, q, paid, day, stop, x, v: q * x, pl: 100 * (x / paid - 1), usd: q * (x - paid), d: px0(s) ? 100 * (x / px0(s) - 1) : 0 }; });
    const live = pos.length && F.shadow.marks[pos[0].s], v = live ? r[7] + pos.reduce((a, p) => a + p.v, 0) : r[5], st = r[4], n = r[10];
    return { id: r[0], sid: r[1], kind: r[2], since: r[3], start: st, v, cash: r[7], prev: r[6], tot: r[8] || r[14] ? 100 * (v / st - 1) : null, usd: v - st, day: !(r[8] || r[14]) ? null : r[6] ? 100 * (v / r[6] - 1) : 0, dusd: v - r[6], days: r[8], run: !!(r[8] || r[14]), dd: Math.min(r[9], 0), n, win: n ? 100 * r[11] / n : null, pf: r[13] < 0 ? r[12] / -r[13] : r[12] > 0 ? 99 : null, up: r[12], down: r[13], fills: r[14], pos, ok: r[16] };
  }
  const sum = (id, A) => { if (!A.length) return null; const t = { id, sid: id, kind: "team", since: A[0].since, start: 0, v: 0, cash: 0, prev: 0, up: 0, down: 0, n: 0, w: 0, fills: 0, pos: [], days: A[0].days, ok: 1, parts: A }; for (const a of A) { ["start", "v", "cash", "prev", "up", "down", "n", "fills"].forEach(k => t[k] += a[k]); t.w += (a.win || 0) * a.n / 100; t.pos.push(...a.pos); if (!a.ok) t.ok = 0; } const beg = t.days || t.fills; t.tot = beg ? 100 * (t.v / t.start - 1) : null; t.usd = t.v - t.start; t.day = !beg ? null : t.prev ? 100 * (t.v / t.prev - 1) : 0; t.dusd = t.v - t.prev; t.win = t.n ? 100 * t.w / t.n : null; t.pf = t.down < 0 ? t.up / -t.down : t.up > 0 ? 99 : null; const e = curve(t); t.dd = e.length > 1 ? drop(e.map(q => q[1])) : 0; return t; };
  const drop = v => { let m = -1e9, d = 0; for (const x of v) { m = Math.max(m, x); d = Math.min(d, 100 * (x / m - 1)); } return d; };
  // what the research found stands in the same list as the 1,000: discoveries and ideas on trial, each with its own account
  const found = (B, A, T) => !B ? [] : [...B.rows.filter(q => !q.live), ...(B.trials || [])].map(q => { const id = "D" + q.id; return { id, v: 1, name: cap(q.name), family: "new", kind: q.size ? "mix" : q.kind === "momentum" ? "ranking" : q.kind === "min" ? "day" : "signal", frame: q.tf || "Daily", status: "history", y: q.y, d: q.d, s: q.s, ey: q.ey, ed: q.ed, es: q.es, n: q.n, win: q.win, pf: q.pf, luck: q.luck, score: q.score, used: q.used, line: q.sp, market: q.in || "", method: "found by the research", found: 1, strong: q.stage === 2 ? 1 : 0, a: A[id] || (T[id] || {}).a || null }; });
  // the strategies of Engine 2.0 (god.json) too
  const two = (g, A) => !g ? [] : Object.entries(g.strategies).filter(([id]) => /^X/.test(id)).map(([id, x]) => { const p = x.past || {}; return { id, v: 1, name: cap(x.name), family: "new", kind: x.kind || "signal", frame: "Daily", status: "history", y: p.y20, d: p.d20, s: p.s20, ey: p.y25, line: p.c, market: "", method: "made by Engine 2.0", found: 1, a: A[id] || null }; });
  function model() {
    if (M && mv === ver) return M; mv = ver; const s = F.shadow, u = F.universe, A = {}, T = {}, old = M && M.u === u ? M : null; const parts = {};
    if (s) for (const r of s.rows) { const a = A[r[0]] = one(r), k = r[0].indexOf("/"); if (k > 0) (parts[r[0].slice(0, k)] ||= []).push(a); }
    let S = old ? old.S0 : [];
    if (u && !old) S = u.rows.map(r => Object.fromEntries(u.cols.map((k, i) => [k, r[i]]))).map(x => ({ ...x, name: cap(x.name) }));
    const S0 = S; for (const x of S0) x.a = x.kind === "mix" ? sum(x.id, parts[x.id] || []) : A[x.id] || null;
    if (s) for (const [t, z] of Object.entries(s.teams || {})) T[t] = { id: t, ...z, a: sum(t, parts[t] || []) };
    if (u) S = S0.concat(found(F.board, A, T), two(F.god, A)); const by = Object.fromEntries(S.map(x => [x.id, x]));
    const spy = !S.some(x => x.a && (x.a.days || x.a.fills)) ? null : spySince(s && s.last ? (Object.values(A)[0] || {}).since : null);
    return M = { u, s, S, S0, by, A, T, spy, on: S.filter(x => x.a && x.a.since && (x.a.days || x.a.fills)), t: s ? s.t : 0 };
  }
  // the S&P 500 since a day's morning (from the close before it)
  function spySince(day) { const e = F.equity; if (!e || !e.spy || !e.spy.length) return null; const S = e.spy; let b = null; for (const [d, p] of S) if (!day || d < day) b = p; b = b || S[0][1]; const n = px("SPY") || S[S.length - 1][1]; return { tot: 100 * (n / b - 1), day: px0("SPY") ? 100 * (n / px0("SPY") - 1) : 0 }; }
  const curve = a => {      // [[day, value]]: every close since the start, then now
    if (a && a.hist) return a.hist.length || a.run ? [["start", a.start], ...a.hist, ...(a.hist.length && a.hist[a.hist.length - 1][0] >= ((F["day/day"] || {}).day || "9") ? [] : [["now", a.v]])] : [];      // a day trader brings its own closes
    const e = F.equity; if (!a || !e) return []; const add = id => (e.v[id] || []), ids = a.parts ? a.parts.map(p => p.id) : [a.id]; const out = []; e.days.forEach((d, i) => { let v = 0, k = 1; for (const id of ids) { const x = add(id)[i]; if (no(x)) { k = 0; break; } v += x; } if (k) out.push([d, v]); });
    if (out.length || a.since) out.unshift(["start", a.start]); if (F.shadow && F.shadow.mode === "open" && out.length) out.push(["now", a.v]); return out; };
  const rets = a => { const v = curve(a).map(q => q[1]), r = []; for (let i = 1; i < v.length; i++) r.push(v[i] / v[i - 1] - 1); return r; };
  const sharpe = r => { if (r.length < 2) return null; const m = r.reduce((a, b) => a + b, 0) / r.length, s = Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / (r.length - 1)); return s ? m / s * Math.sqrt(252) : null; };
  const name = id => { const m = model(); if (m.by[id]) return m.by[id].name; if (m.T[id]) return m.T[id].name; if (/^D\d+$/.test(id)) { const b = ((F.board || {}).rows || []).find(r => r.ref === "e" + id.slice(1)); return b ? b.name : "Idea " + id.slice(1); } const k = id.indexOf("/"); if (k > 0) return `${name(id.slice(k + 1))}, in ${name(id.slice(0, k))}`; if (/^[GY]/.test(id) && ((F.shadow || {}).groups || {})[id]) return F.shadow.groups[id].name; if (/^X\d+$/.test(id) && ((F.god || {}).strategies || {})[id]) return F.god.strategies[id].name; return LEG[id] || id; };
  const LEG = { mom134: "Momentum Leaders", rev62: "Dip Buyer", maxmom: "Steady Climbers", mom50: "Momentum Classic", frog: "Smooth Trend Riders", cash: "Cash" };
  const part = id => { if (/^[GY]/.test(id)) return "acct/" + id[0].toLowerCase(); if (/^X\d+$/.test(id)) return "acct/x" + Math.floor(+id.slice(1) / 25); const k = id.indexOf("/"), t = k > 0 ? id.slice(0, k) : null; return t ? "acct/t" + (t[0] === "L" ? Math.floor((+t.slice(1) - 1) / 25) : t) : id[0] === "L" ? "acct/" + Math.floor((+id.slice(1) - 1) / 25) : "acct/d" + Math.floor(+id.slice(1) / 25); };
  const sheet = id => { const k = "strat/" + Math.floor((+id.slice(1) - 1) / 25); need(k, 1800); return F[k] && F[k][id]; }, books = id => { const k = part(id); need(k, 120); return F[k] && F[k][id]; };
  const exp = id => { const k = "more/" + Math.floor(id / 25); need(k, 1800); return F[k] && F[k][id]; };

  // ---------- rankings: what is counted, and when a result is long enough to count ----------
  const GRADES = [["grade", "Grade", "All areas together, out of 100 points."], ["profit", "Profit", "Points for profit and for the lead over the S&P 500."], ["risk", "Risk", "Points for calm: small falls, small swings, short waits for a new top."], ["luck", "Skill, not luck", "Points for a lead that came evenly and doesn't hang on a few days, stocks or settings."], ["costs", "Real costs", "Points for what is left with double costs and late purchases."], ["today", "Today's market", "Points for its results on past days when the market looked like now."], ["team", "Teamwork", "Points for moving differently from the market and from the other good ones."], ["live", "Live results", "Points for its results with real prices."]];
  const RANKS = [
    ...GRADES.map(([k, n, how], i) => ({ k: "g_" + k, w: "grade", n, how, v: x => i ? GR.area(x.id, k) : GR.g(x.id), f: v => i ? it(v) : nf(v, 1), min: x => !no(i ? GR.area(x.id, k) : GR.g(x.id)), need: k === "live" ? "a first live day" : "a grade" })),
    { k: "tot", w: "live", n: "Profit since the start", how: "Value of the shadow account now against its first $1,000. Costs are included.", v: x => x.a && x.a.since ? x.a.tot : null, f: v => pc(v, 2), min: x => x.a && x.a.run, need: "a first order" },
    { k: "day", w: "live", n: "Today", how: "Value now against the last close.", v: x => x.a ? x.a.day : null, f: v => pc(v, 2), min: x => x.a && x.a.run, need: "a first order" },
    { k: "vo", w: "live", n: "Better than its original", how: "For strategies made by the Lab: its profit minus the profit of the strategy it was made from, over the same days.", v: x => MD.to(x.id), f: v => pc(v, 2), min: x => !no(MD.to(x.id)), need: "a first order, also of its original" },
    { k: "week", w: "live", n: "Last 5 days", how: "Value now against the close five trading days ago.", v: x => back(x, 5), f: v => pc(v, 2), min: x => x.a && x.a.days >= 5, need: "5 closed days" },
    { k: "month", w: "live", n: "Last 21 days", how: "Value now against the close 21 trading days ago.", v: x => back(x, 21), f: v => pc(v, 1), min: x => x.a && x.a.days >= 21, need: "21 closed days" },
    { k: "risk", w: "live", n: "Profit for the risk", how: "Sharpe ratio: average daily profit divided by how much the days swing, for a whole year. Under 20 days it is mostly chance, so nobody is ranked before.", v: x => sharpe(rets(x.a)), f: v => nf(v), min: x => x.a && x.a.days >= 20, need: "20 closed days" },
    { k: "dd", w: "live", n: "Smallest drop", how: "The deepest fall from a top of the account. Only accounts that have traded at least 5 times.", v: x => x.a ? x.a.dd : null, f: v => pc(v, 1), min: x => x.a && x.a.days >= 10 && x.a.fills >= 5, need: "10 closed days and 5 fills" },
    { k: "even", w: "live", n: "Most even", how: "How many of the closed days ended with a profit.", v: x => { const r = rets(x.a); return r.length ? 100 * r.filter(v => v > 0).length / r.length : null; }, f: v => dn(v), min: x => x.a && x.a.days >= 20, need: "20 closed days" },
    { k: "win", w: "live", n: "Most winning trades", how: "How many of the finished trades made money. A high figure alone says little: one big loss can cost more than many small gains.", v: x => x.a ? x.a.win : null, f: v => dn(v), min: x => x.a && x.a.n >= 20, need: "20 finished trades" },
    { k: "pf", w: "live", n: "Gains against losses", how: "Dollars won in finished trades divided by dollars lost.", v: x => x.a ? x.a.pf : null, f: v => v >= 99 ? "no loss" : nf(v), min: x => x.a && x.a.n >= 20, need: "20 finished trades" },
    { k: "y", w: "past", n: "Profit a year, unseen years", how: "2020 to 2026. The settings are fixed; the years before were not used here. Costs are included.", v: x => x.y, f: v => pc(v, 1), min: x => !no(x.y), need: "a finished test" },
    { k: "s", w: "past", n: "Profit for the risk", how: "Sharpe ratio of 2020 to 2026.", v: x => x.s, f: v => nf(v), min: x => !no(x.s), need: "a finished test" },
    { k: "ey", w: "past", n: "Exam 2025 and 2026", how: "Profit a year in the two newest years, which were kept back until the end.", v: x => x.ey, f: v => pc(v, 1), min: x => !no(x.ey), need: "a finished test" },
    { k: "d", w: "past", n: "Smallest drop", how: "The deepest fall from a top since 2020.", v: x => x.d, f: v => pc(v, 0), min: x => !no(x.d) && x.y > 0, need: "a profitable test" },
    { k: "score", w: "past", n: "Total mark", how: "Profit, risk, exam, stability, costs, number of trades and luck in one mark from 0 to 100. The weights are in Settings of the research engine and are never changed after seeing results.", v: x => x.score, f: v => it(v), min: x => !no(x.score), need: "a finished test" },
    { k: "luck", w: "past", n: "Least likely to be luck", how: "Chance that the result is real when one remembers that 1,000 strategies were tried (deflated Sharpe ratio).", v: x => no(x.luck) ? null : 100 * x.luck, f: v => dn(v), min: x => !no(x.luck), need: "a finished test" }];
  const back = (x, n) => { const v = curve(x.a), now = v.length && v[v.length - 1][0] === "now", C = now ? v.slice(0, -1) : v, i = C.length - 1 - n + (now ? 1 : 0); return i >= 0 && x.a ? 100 * (x.a.v / C[i][1] - 1) : null; };
  function rank(k, set) { const R = RANKS.find(r => r.k === k); const L0 = (set || model().S).filter(R.min).map(x => ({ x, v: R.v(x) })).filter(q => !no(q.v)); L0.sort((a, b) => b.v - a.v); return { R, L: L0, wait: (set || model().S).length - L0.length }; }

  // ---------- drawing ----------
  const FAM = { rebound: "Rebound", trend: "Trend", momentum: "Momentum", bands: "Bands", volume: "Volume", breakout: "Breakout", pattern: "Candle patterns", statistical: "Statistics", intraday: "Day trading", volatility: "Calm and storm", funds: "Funds", regime: "Market states", timeframes: "Several time frames", gap: "Opening gaps", system: "Systems", risk: "Risk", season: "Calendar", relative: "Relative strength", mix: "Mixes", new: "New from the Lab", results: "Company results", insiders: "Insider purchases", news: "Announcements", model: "Model of all signals", invented: "Invented signals", shares: "Own shares bought back", holders: "Big funds", mood: "Market mood" };
  const spark = (v, w = 72, h = 18, col) => { if (!v || v.length < 2) return ""; const lo = Math.min(...v), hi = Math.max(...v), k = hi - lo || 1; return `<svg class="sp" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${v.map((x, i) => (i ? "L" : "M") + (1 + i / (v.length - 1) * (w - 2)).toFixed(1) + " " + (h - 2 - (x - lo) / k * (h - 4)).toFixed(1)).join("")}" fill="none" stroke="${col || (v[v.length - 1] >= v[0] ? "var(--up)" : "var(--dn)")}" stroke-width="1.4" stroke-linejoin="round"/></svg>`; };
  // lines with a cross under the finger or mouse. S: [{ n, v, col, w, dash }], X: labels of the points, o: { h, log, f, base }
  function lines(el, S, X, o = {}) {
    S = S.filter(s => s.v && s.v.filter(v => !no(v)).length > 1); if (!S.length) { el.innerHTML = `<p class="mt">${o.none || "The first point comes with the next close."}</p>`; return; }
    const W = Math.max(200, el.clientWidth), H = o.h || 200, r = o.r ?? 52, b = 18, n = Math.max(...S.map(s => s.v.length)), g = o.log ? v => Math.log(Math.max(v, 1e-6)) : v => v, A = S.flatMap(s => s.v.filter(v => !no(v)).map(g)); if (!no(o.base)) A.push(g(o.base));
    let lo = Math.min(...A), hi = Math.max(...A); const m = (hi - lo || Math.abs(hi) * .01 || 1) * .07; lo -= m; hi += m;
    const x = i => i / (n - 1) * (W - r), y = v => 6 + (1 - (g(v) - lo) / (hi - lo)) * (H - b - 12), f = o.f || (v => v.toFixed(2)), un = o.log ? Math.exp : v => v;
    const stp = (z => { const e = 10 ** Math.floor(Math.log10(z)); return (z / e < 1.5 ? 1 : z / e < 3.5 ? 2 : z / e < 7.5 ? 5 : 10) * e; })((hi - lo) / 4), z0 = no(o.base) ? 0 : o.base, tk = o.log ? [0, 1, 2, 3].map(k => lo + (hi - lo) * (k + .5) / 4) : Array.from({ length: 12 }, (_, i) => z0 + (Math.ceil((lo - z0) / stp) + i) * stp).filter(q => q <= hi);
    const gl = tk.map(q => { const Y = (6 + (1 - (q - lo) / (hi - lo)) * (H - b - 12)).toFixed(1); return `<line x1="0" x2="${W - r}" y1="${Y}" y2="${Y}" class="gl"/><text x="${W - r + 7}" y="${+Y + 3.5}">${f(un(q))}</text>`; }).join("");
    const k = Math.min(n, W > 560 ? 6 : 4), xl = Array.from({ length: k }, (_, i) => Math.round(i * (n - 1) / (k - 1 || 1))).map((i, j) => `<text x="${x(i).toFixed(0)}" y="${H - 4}" text-anchor="${j === 0 ? "start" : j === k - 1 ? "end" : "middle"}">${esc((o.xl || (q => q))(X[i]))}</text>`).join("");
    // the first line shows money: green above the start, red below it
    const id = "ln" + (lines.k = (lines.k || 0) + 1), Y0 = no(o.base) ? 0 : y(o.base), H0 = H - b, cut = Math.max(0, Math.min(1, Y0 / H0)); let grad = ""; if (!no(o.base) && !o.plain) { const z = S[0], q = z.v.filter(v => !no(v)); S = [{ ...z, col: q[q.length - 1] >= o.base ? "var(--up)" : "var(--dn)", st: `url(#${id})`, w: z.w || 2, fill: 1 }, ...S.slice(1)]; const gr = (i, A) => `<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${H0}">${A.map(([k, c, p]) => `<stop offset="${k.toFixed(4)}" stop-color="var(--${c})" stop-opacity="${p}"/>`).join("")}</linearGradient>`; grad = `<defs>${gr(id, [[cut, "up", 1], [cut, "dn", 1]])}${gr(id + "f", [[0, "up", .3], [cut, "up", 0], [cut, "dn", 0], [1, "dn", .3]])}</defs>`; }
    const area = v => { const I = v.map((q, i) => no(q) ? -1 : i).filter(i => i >= 0); return "M" + x(I[0]).toFixed(1) + " " + Y0.toFixed(1) + I.map(i => "L" + x(i).toFixed(1) + " " + y(v[i]).toFixed(1)).join("") + "L" + x(I[I.length - 1]).toFixed(1) + " " + Y0.toFixed(1) + "Z"; };
    const path = v => { let p = "", up = 1; v.forEach((q, i) => { if (no(q)) { up = 1; return; } p += (up ? "M" : "L") + x(i).toFixed(1) + " " + y(q).toFixed(1); up = 0; }); return p; };
    el.innerHTML = `<div class="ch"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grad}${gl}${grad ? `<path d="${area(S[0].v)}" fill="url(#${id}f)"/>` : ""}${no(o.base) ? "" : `<line x1="0" x2="${W - r}" y1="${y(o.base).toFixed(1)}" y2="${y(o.base).toFixed(1)}" class="bs"/>`}${o.mark && o.mark.i > 0 ? `<g class="mk"><line x1="${x(o.mark.i).toFixed(1)}" x2="${x(o.mark.i).toFixed(1)}" y1="4" y2="${H - b}"/><text x="${(x(o.mark.i) + (x(o.mark.i) > W - r - 130 ? -5 : 5)).toFixed(1)}" y="14" text-anchor="${x(o.mark.i) > W - r - 130 ? "end" : "start"}">${esc(o.mark.t)}</text></g>` : ""}${xl}${S.map(s => `<path d="${path(s.v)}" fill="none" stroke="${s.st || s.col}" stroke-width="${s.w || 1.6}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""} stroke-linejoin="round" opacity="${s.op || 1}"/>`).join("")}<g class="cx" style="display:none"><line y1="4" y2="${H - b}"/>${S.map(s => `<circle r="3.5" fill="${s.col}"/>`).join("")}</g></svg><div class="ct"></div></div>${S.length > 1 && !o.nolegend ? `<div class="lg">${S.map(s => `<span><i style="background:${s.col}"></i>${esc(s.n)}</span>`).join("")}</div>` : ""}`;
    const bx = el.querySelector(".ch"), g0 = bx.querySelector(".cx"), t = bx.querySelector(".ct"), C = [...g0.querySelectorAll("circle")], ln = g0.querySelector("line");
    const mv = e => { const R = bx.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - R.left) / (W - r) * (n - 1)))); g0.style.display = ""; ln.setAttribute("x1", x(i)); ln.setAttribute("x2", x(i)); S.forEach((s, j) => { const v = s.v[i]; C[j].style.display = no(v) ? "none" : ""; if (!no(v)) { C[j].setAttribute("cx", x(i)); C[j].setAttribute("cy", y(v)); } }); t.innerHTML = `<em>${esc((o.xt || o.xl || (q => q))(X[i]))}</em>${S.map(s => no(s.v[i]) ? "" : `<div><i style="background:${s.col}"></i>${esc(s.n)}<b>${f(s.v[i])}</b></div>`).join("")}`; t.style.display = "block"; const q = x(i), w = t.offsetWidth; t.style.left = (q + w + 24 > W ? Math.max(0, q - w - 12) : q + 12) + "px"; };
    bx.onpointermove = mv; bx.onpointerdown = mv; bx.onpointerleave = () => { g0.style.display = "none"; t.style.display = "none"; };
  }
  // points: every strategy one dot. P0: [{ x, y, id, col }]
  function dots(el, P0, o) {
    const W = Math.max(220, el.clientWidth), H = o.h, r = 46, b = 30, dpr = devicePixelRatio || 1, pick = (k, q) => { const a = P0.map(p => p[k]).sort((m, n) => m - n); return a.length ? a[Math.floor(q * (a.length - 1))] : 0; };
    if (!P0.length) { el.innerHTML = `<p class="mt">Nothing to show yet.</p>`; return; }
    const x0 = o.x0 ?? pick("x", .004), x1 = o.x1 ?? pick("x", .996), y0 = o.y0 ?? pick("y", .004), y1 = o.y1 ?? pick("y", .996), X = v => 8 + Math.max(0, Math.min(1, (v - x0) / (x1 - x0 || 1))) * (W - r - 16), Y = v => 8 + (1 - Math.max(0, Math.min(1, (v - y0) / (y1 - y0 || 1)))) * (H - b - 14);
    el.innerHTML = `<div class="ch"><canvas style="width:${W}px;height:${H}px" width="${W * dpr}" height="${H * dpr}"></canvas><div class="ct"></div></div>`; const cv = el.querySelector("canvas"), g = cv.getContext("2d"), cs = getComputedStyle(document.documentElement), col = v => v.startsWith("var") ? cs.getPropertyValue(v.slice(4, -1)).trim() : v, t = el.querySelector(".ct");
    const draw = hi => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.font = "11px Commissioner, sans-serif"; g.fillStyle = col("var(--dim)"); g.strokeStyle = col("var(--line)"); g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { const v = y0 + (y1 - y0) * (i + .5) / 5, w = x0 + (x1 - x0) * (i + .5) / 5; g.beginPath(); g.moveTo(8, Y(v)); g.lineTo(W - r, Y(v)); g.stroke(); g.textAlign = "left"; g.fillText(o.fy(v), W - r + 7, Y(v) + 4); g.textAlign = "center"; g.fillText(o.fx(w), X(w), H - 16); }
      if (o.diag) { g.setLineDash([3, 4]); g.beginPath(); const a = Math.max(x0, y0), z = Math.min(x1, y1); g.moveTo(X(a), Y(a)); g.lineTo(X(z), Y(z)); g.stroke(); g.setLineDash([]); } if (y0 < 0 && y1 > 0) { g.strokeStyle = col("var(--dim)"); g.globalAlpha = .5; g.beginPath(); g.moveTo(8, Y(0)); g.lineTo(W - r, Y(0)); g.stroke(); g.globalAlpha = 1; }
      g.textAlign = "right"; g.fillText(o.nx, W - r, H - 2); g.textAlign = "left"; g.fillText(o.ny, 10, 15); g.globalAlpha = .72; for (const p of P0) { g.fillStyle = col(p.col); g.beginPath(); g.arc(X(p.x), Y(p.y), p.r || 2.6, 0, 7); g.fill(); } g.globalAlpha = 1; if (hi) { g.strokeStyle = col("var(--text)"); g.lineWidth = 1.5; g.beginPath(); g.arc(X(hi.x), Y(hi.y), 6, 0, 7); g.stroke(); } };
    draw(); let cur = null; const find = e => { const R = cv.getBoundingClientRect(), a = e.clientX - R.left, z = e.clientY - R.top; let q = null, d = 420; for (const p of P0) { const k = (X(p.x) - a) ** 2 + (Y(p.y) - z) ** 2; if (k < d) { d = k; q = p; } } return q; };
    cv.onpointermove = cv.onpointerdown = e => { const p = find(e); if (p === cur) return; cur = p; draw(p); if (!p) { t.style.display = "none"; return; } t.innerHTML = o.tip(p); t.style.display = "block"; const w = t.offsetWidth; t.style.left = (X(p.x) + w + 20 > W ? Math.max(0, X(p.x) - w - 12) : X(p.x) + 12) + "px"; t.style.top = Math.max(0, Y(p.y) - 20) + "px"; };
    cv.onpointerleave = () => { cur = null; draw(); t.style.display = "none"; }; cv.onclick = e => { const p = find(e); if (p && o.go) o.go(p.id); }; cv.style.cursor = "crosshair";
  }
  // THE FIELD: every strategy is one cell, side by side with its family. Colour = its result.
  const heat = (v, m) => { if (no(v)) return [26, 33, 39]; const k = Math.min(1, Math.abs(v) / (m || 1)) ** .7, a = [33, 41, 48], z = v >= 0 ? [62, 201, 139] : [240, 104, 92]; return a.map((q, i) => Math.round(q + (z[i] - q) * k)); };
  function field(el, o) {
    const S = model().S; if (!S.length) return; const W = el.clientWidth, H = o.h || el.clientHeight, dpr = devicePixelRatio || 1, G = {}; S.forEach(x => (G[x.family] ||= []).push(x)); const K = Object.keys(G).sort((a, b) => G[b].length - G[a].length);
    const val = o.val, top = o.max || [...S.map(val).filter(v => !no(v)).map(Math.abs)].sort((a, b) => a - b)[Math.floor(S.length * .95) || 0] || 1; let cv = el.querySelector("canvas");
    // cells flow in rows; a family begins with its name in the first column, on wide screens in several columns
    const lab = o.lab ?? 104, cols = o.cols || 1, gap = 14, cw = (W - gap * (cols - 1)) / cols; let cell = o.cell || 13, rowsOf; const fit = c0 => { const per = Math.floor((cw - lab) / c0); return K.map(k => Math.ceil(G[k].length / per)); };
    if (!o.cell) for (cell = 26; cell > 5; cell -= .5) { rowsOf = fit(cell); const t = rowsOf.reduce((a, b) => a + b, 0) * cell + K.length * 5; if (t / cols + (cols > 1 ? Math.max(...rowsOf) * cell * .5 : 0) <= H) break; } rowsOf = fit(cell); const per = Math.floor((cw - lab) / cell), hs = rowsOf.map(r => r * cell + 5), all = hs.reduce((a, b) => a + b, 0); let c1 = 0, y = 0, end = 0; const pos = K.map((k, i) => { if (cols > 1 && y > 0 && y + hs[i] / 2 > all / cols && c1 < cols - 1) { c1++; y = 0; } const q = [c1 * (cw + gap), y]; y += hs[i]; end = Math.max(end, y); return q; });
    const h = o.grow ? Math.ceil(end) : H; if (!cv) { el.innerHTML = `<canvas></canvas><div class="ct"></div>`; cv = el.querySelector("canvas"); } if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(h * dpr); cv.style.width = W + "px"; cv.style.height = h + "px"; }
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, h); const at0 = []; const cs = getComputedStyle(document.documentElement), dim = cs.getPropertyValue("--dim").trim(), tx = cs.getPropertyValue("--text").trim();
    K.forEach((k, i) => { const [x0, y0] = pos[i], A = G[k].map(x => [x, val(x)]); if (o.sort !== 0) A.sort((a, b) => (no(b[1]) ? -1e9 : b[1]) - (no(a[1]) ? -1e9 : a[1])); if (lab) { g.font = "500 12px Commissioner, sans-serif"; g.fillStyle = tx; g.textBaseline = "middle"; const mid = y0 + Math.min(cell, 14) / 2 + 1; g.fillText(FAM[k] || k, x0, mid, lab - 34); g.fillStyle = dim; g.textAlign = "right"; g.fillText(A.length, x0 + lab - 10, mid); g.textAlign = "left"; }
      A.forEach(([x, v], j) => { const X = x0 + lab + (j % per) * cell, Y = y0 + Math.floor(j / per) * cell, q = heat(v, top); g.fillStyle = `rgb(${q})`; g.fillRect(X, Y, cell - 1.5, cell - 1.5); if (o.sel === x.id) { g.strokeStyle = tx; g.lineWidth = 1.5; g.strokeRect(X - .5, Y - .5, cell - .5, cell - .5); } at0.push([X, Y, x, v]); }); });
    const t = el.querySelector(".ct"), find = e => { const R = cv.getBoundingClientRect(), a = e.clientX - R.left, z = e.clientY - R.top; return at0.find(q => a >= q[0] && a < q[0] + cell && z >= q[1] && z < q[1] + cell); };
    cv.onpointermove = e => { const q = find(e); if (!q) { t.style.display = "none"; cv.style.cursor = ""; return; } cv.style.cursor = "pointer"; t.innerHTML = `<em>${q[2].id}</em><strong>${esc(q[2].name)}</strong><div>${o.what}<b class="${cl(q[3])}">${o.f(q[3])}</b></div>`; t.style.display = "block"; const w = t.offsetWidth; t.style.left = Math.max(0, Math.min(W - w, q[0] + 18)) + "px"; t.style.top = (q[1] + 70 > h ? q[1] - 62 : q[1] + 22) + "px"; };
    cv.onpointerleave = () => t.style.display = "none"; cv.onclick = e => { const q = find(e); if (q) o.go(q[2].id); }; return { top, h };
  }
  // a long list that draws only what is on the screen
  function long(el, n, rh, row, o = {}) {
    if (!el._v) { el.innerHTML = `<div class="v0"><div class="v1"></div></div>`; el._v = { a: -1, z: -1 }; el.addEventListener("scroll", () => el._v && el._v.draw && el._v.draw(), { passive: true }); }
    const V = el._v, bx = el.firstChild, sc = o.page ? document.scrollingElement : el; bx.style.height = n * rh + "px";
    V.draw = (force) => { const top = o.page ? Math.max(0, -el.getBoundingClientRect().top) : el.scrollTop, h = o.page ? innerHeight : el.clientHeight, a = Math.max(0, (Math.floor(top / rh / 12) - 1) * 12), z = Math.min(n, (Math.ceil((top + h) / rh / 12) + 1) * 12);      // in blocks of 12, so that scrolling seldom draws
      if (!force && a === V.a && z === V.z) return; V.a = a; V.z = z; let s = ""; for (let i = a; i < z; i++) s += row(i); const k = bx.firstChild; k.style.transform = `translateY(${a * rh}px)`; if (k._h !== s) { k.innerHTML = s; k._h = s; } };
    V.draw(true); void sc; return V;
  }
  const put = (n, h) => { if (n && n._h !== h) { n.innerHTML = h; n._h = h; } };

  // ---------- settings from the other app: locked with a code that only the two screens show (the same method as in Helios) ----------
  const KEYS = ["tb_token", "tb_repo", "tb_akid", "tb_asec"], ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ2345679", norm = q => String(q).toUpperCase().replace(/[^A-Z0-9]/g, ""), show = q => norm(q).replace(/(.{4})(?=.)/g, "$1-");
  function code() { let o = ""; while (o.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && o.length < 12) o += ABC[b % 31]; return o; }
  async function unlock(text, cd) {
    const m = String(text).replace(/\s+/g, "").match(/TB1\.([A-Za-z0-9+/=]{60,})/); if (!m) throw new Error("this is not a settings text: it starts with TB1.");
    let j; try { const b = Uint8Array.from(atob(m[1]), q => q.charCodeAt(0)), k = await crypto.subtle.importKey("raw", new TextEncoder().encode(norm(cd)), "PBKDF2", false, ["deriveKey"]), y = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: b.slice(0, 16), iterations: 600000 }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]); j = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(16, 28) }, y, b.slice(28)))); } catch (e) { throw new Error("the text does not fit the code on this screen. Make it again with this code"); }
    if (Math.abs(Date.now() - j.at) > 36e5) throw new Error("the text is older than one hour. Make a new one"); take(j.o);
  }
  function take(o) { if (!o || typeof o !== "object") throw new Error("nothing arrived"); if (o.tb_akid && !String(o.tb_akid).startsWith("PK")) throw new Error("only paper keys are allowed"); if (!o.tb_token) throw new Error("the other app has no connection to GitHub yet"); KEYS.forEach(k => { if (typeof o[k] === "string") LS.setItem(k, o[k]); }); Object.keys(at).forEach(k => delete at[k]); accAt = 0; pull(); }
  const forget = async () => { KEYS.forEach(k => LS.removeItem(k)); const d = await db; if (d) d.transaction("f", "readwrite").objectStore("f").clear(); location.reload(); };

  const start = () => { pull(); setInterval(() => { if (!quiet()) pull(); }, 5000); setInterval(tick, 1000); document.addEventListener("visibilitychange", () => { if (!quiet()) { pull(); wide = 0; tick(); } }); };
  return { brief, lead, LS, B, cfg, esc, no, mi, pc, p0, dn, nf, it, us, ud, cl, c, few, hm, hms, dm, dy, when, age, cap, F, need, once, keep, kept, pull, on: f => subs.push(f), model, curve, rets, sharpe, name, sheet, books, exp, RANKS, rank, back, STAT, FAM, spark, lines, dots, field, heat, long, put, px, px0, open, keys, real, code, show, unlock, take, forget, start, watch: S => { fast = S; }, hot: () => { hotAt = Date.now(); }, now: s => P[s], calls, at, bad, drop, ask, spySince,
    get ver() { return ver; }, get fault() { return fault; }, get live() { return { at: liveAt, err: liveErr, on: keys() && open() }; } };
})();
