// LAB: the grade out of 100 of every strategy, and the Top 5: the ones Claude would choose for the bot today. The PC works the grades out (bot/research/grade.py);
// nothing here reaches a bot. Files: grade.json (one row per strategy, the five, The Forge) and grade/N.json (every aspect of 60 strategies).
const GR = (() => {
  const { esc, no, pc, nf, dn, it, us, c, few, dm, F, need, put, model } = L, { mt, sec, fg } = PT, PH = document.documentElement.classList.contains("ph"), $ = (q, r) => r.querySelector(q);
  const file = () => { need("grade", 120); return F.grade || null; }, words = n => few(n, "strategy").replace("strategys", "strategies"), day = t => new Date(t * 1000).toISOString().slice(0, 10);
  const SOON = "The PC gives every strategy its grade. The first ones appear here as soon as it has finished.";
  // id -> { g, a: { profit, risk, ... }, lim, days, ch }
  const of = id => { const f = F.grade, r = f && f.rows[id]; if (!r) return null; const n = f.areas.length; return { g: r[0], a: Object.fromEntries(f.areas.map((a, i) => [a[0], r[1 + i]])), lim: r[1 + n] || [], days: r[2 + n] || 0, ch: r[3 + n] }; };
  const g = id => { const r = F.grade && F.grade.rows[id]; return r ? r[0] : null; }, area = (id, k) => { const o = of(id); return o ? o.a[k] : null; };
  const team = id => /^[GTRY]/.test(id);
  let P0 = null, pt = 0; const places = () => { const f = F.grade; if (!f) return {}; if (pt !== f.t) { pt = f.t; const A = Object.keys(f.rows).filter(i => !team(i)).sort((a, b) => f.rows[b][0] - f.rows[a][0]); P0 = { n: A.length, at: Object.fromEntries(A.map((i, k) => [i, k + 1])) }; } return P0; };
  // the real days count little by little: nothing at first, never more than two fifths
  const liveShare = days => { const [m, h] = F.grade.live; return m * days / (days + h); };
  const acct = id => { const m = model(), x = m.by[id]; if (x && x.a) return x.a; if (m.A[id]) return m.A[id]; if (m.T[id]) return m.T[id].a; const d = DT.model(), a = d && d.by[id]; return a ? { ...a, tot: a.f || a.days ? a.tot : null, run: !!(a.f || a.days) } : null; };
  const link = id => { const m = model(); return `data-go="${/^[GY]/.test(id) ? "acc" : m.T[id] ? "team" : !(m.by[id] || {}).a && (DT.model() || { by: {} }).by[id] ? "day" : "uni"}:${id}"`; };
  const chg = v => no(v) || Math.abs(v) < .05 ? "" : `<span class="${v > 0 ? "up" : "dn"}">${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} since yesterday</span>`;
  const bars = o => `<div class="gr-a">${F.grade.areas.map(([k, n, w]) => { const v = o.a[k], q = liveShare(o.days), s = k === "live" ? 100 * q : w * (1 - q); return `<div><span>${n}</span><i><u style="width:${no(v) ? 0 : v}%"></u></i><b>${it(v)}</b><small>${k === "live" && no(v) ? "not yet" : `counts ${s < 1 && s > 0 ? "under 1" : it(s)}%`}</small></div>`; }).join("")}</div>`;

  // ---------- one strategy: the tab Grade of its page ----------
  const fig = (v, u) => no(v) ? "–" : u === "%" ? `${nf(v, Math.abs(v) >= 100 ? 0 : 1)}%` : u === "$" ? us(v) : u === "x" ? `${nf(v, 2)} times` : Math.abs(v) >= 100 ? it(v) : nf(v, 2);
  const aspects = id => { const f = F.grade, k = f && f.at[id]; if (no(k)) return null; need("grade/" + k, 900); const s = (F["grade/" + k] || {})[id]; return s ? f.aspects.map((a, i) => ({ k: a[0], area: a[1], n: a[2], u: a[3], w: a[4], v: s[i] ? s[i][0] : null, p: s[i] ? s[i][1] : null })) : null; };
  const AR = () => Object.fromEntries(F.grade.areas.map(a => [a[0], a[1]]));
  // its three strongest and two weakest sides: from different areas, and weighty ones first
  // only sides that one sentence explains; the tab Grade shows all of them
  const PLAIN = { y_all: "Profit a year over all years", lead_all: "Ahead of the S&P 500 over all years, a year", lead_3y: "Ahead of the S&P 500 in the last 3 years, a year", lead_1y: "Against the S&P 500 in the last year", roll_low: "Result of a weak 12 months", dd: "Deepest fall", dd_1y: "Deepest fall of the last year", dd_now: "Below its top today", under_long: "Longest wait for a new top, in months", worst_month: "Worst month", up_months: "Months with a profit", years_ahead: "Years ahead of the S&P 500", roll_up: "Chance of a profit after 12 months", roll_worst: "Worst 12 months against the S&P 500", ahead_months: "Months ahead of the S&P 500", worst_half: "Profit a year with its worst stocks", trades: "Trades to judge it by", win: "Trades with a profit", pf: "Won for every $1 lost", cost2: "Profit a year with double costs", late: "Profit a year when it buys a day late", alike_y: "Profit a year on days like today", cl_worst: "Against the S&P 500 in its worst kind of market", corr_spy: "Moves like the S&P 500 (1 is the same)", corr_top: "Moves like the other good ones (1 is the same)" };
  function sides(id) {
    const A0 = aspects(id); if (!A0) return null; const A1 = A0.filter(q => PLAIN[q.k]).map(q => ({ ...q, n: PLAIN[q.k] })), A = A1.length ? A1 : A0; const W = Object.fromEntries(F.grade.areas.map(a => [a[0], a[2] || 8])), B = A.filter(q => !no(q.p) && q.area !== "live"), take = (S, n) => { const o = [], used = {}; for (const q of S) { if (used[q.area]) continue; used[q.area] = 1; o.push(q); if (o.length === n) break; } return o; };
    const z = q => (q.p - 50) * q.w * Math.sqrt(W[q.area]), up = take([...B].sort((a, b) => z(b) - z(a)).filter(q => q.p >= 60), 3); return { up, dn: take([...B].sort((a, b) => z(a) - z(b)).filter(q => q.p < 50), 2) };
  }
  const than = p => p >= 50 ? `better than ${it(Math.min(p, 99))}% of all` : `weaker than ${it(Math.min(100 - p, 99))}% of all`;

  function sheet(id) {
    const f = file(), o = of(id); if (!f) return mt(SOON); if (!o) return mt("This one has no grade yet. It gets one when the PC has tested it.");
    const p = places(), at = p.at[id], A = aspects(id), N = AR(), known = A ? A.filter(q => !no(q.p)).length : 0;
    return `<div class="gr-t"><strong>${nf(o.g, 1)}</strong><div><b>of 100 points</b><span>${at ? `Number ${it(at)} of ${words(p.n)}` : "A portfolio of several strategies"}</span>${chg(o.ch)}</div></div>`
      + (o.lim.length ? `<p class="gr-w">${o.lim.map(k => esc(f.limits[k] || k)).join(" ")} That is why it can't get more points.</p>` : "") + bars(o) + RD.road(id)
      + `<p class="mt">${known ? `${it(known)} of ${it(f.aspects.length)} things are known about it. ` : ""}100 is the best and 50 an ordinary strategy. For strategies the Lab found, a part of the past profit is taken off, because a search always finds some luck too. So the figures here can be lower than in the past test.</p>`
      + (A ? f.areas.map(([k, n]) => { const B = A.filter(q => q.area === k && !no(q.p)).sort((a, b) => b.w - a.w || b.p - a.p); return B.length ? sec(`${N[k]}: ${it(o.a[k])}`, `<div class="gr-l">${B.map(q => `<div><span>${esc(q.n)}</span><b>${fig(q.v, q.u)}</b><i><u style="width:${q.p}%"></u></i><em>${it(q.p)}</em></div>`).join("")}</div>`) : ""; }).join("") : mt("Reading all aspects…"));
  }

  // ---------- the Top 5 ----------
  const side = q => `<li><span>${esc(q.n)}: ${fig(q.v, q.u)}</span><small>${than(q.p)}</small></li>`;
  function top5() {
    const f = file(); if (!f) return `<div class="hl"><h1>The Top 5</h1><p>The five strategies Claude would choose for your bot. ${SOON}</p></div>`;
    const Z = f.five, I = Z.now || [], T = I.map(i => ({ i, a: acct(i), o: of(i) })), run = T.filter(q => q.a && q.a.run), R = run.map(q => Z.since[q.i] ? MD.since(q.a, day(Z.since[q.i])) : null).filter(v => !no(v)), mean = A => A.length ? A.reduce((x, y) => x + y, 0) / A.length : null, D = run.map(q => q.a.day).filter(v => !no(v));
    const C = (Z.alike || []).flatMap((r, i) => r.filter((_, j) => j > i)), al = mean(C), p = places();
    return `<div class="hl"><h1>The Top 5</h1><p>The five strategies Claude would choose for your bot today, out of ${it(p.n)}. This is only a list: nothing here goes to your bot.</p></div>`
      + (I.length ? fg([["Average grade", nf(mean(T.map(q => q.o ? q.o.g : null).filter(v => !no(v))), 1)], ["Today", D.length ? c(mean(D), pc(mean(D), 2)) : "–", "average"], ["Since chosen", R.length ? c(mean(R), pc(mean(R), 2)) : "–", "average, live"], no(al) ? null : ["Move alike", dn(al), "0 is not at all"]]) : mt("No strategy is good enough at the moment."))
      + `<div class="gr-5">${T.map(({ i, a, o }, k) => { const s = sides(i), v = Object.fromEntries((aspects(i) || []).map(q => [q.k, q.v])); return `<section ${link(i)}><header><em>${k + 1}</em><div><b>${esc(L.name(i))}</b><span>${i}${Z.since[i] ? `, in the list since ${dm(Z.since[i])}` : ""}</span></div><strong>${o ? nf(o.g, 1) : "–"}</strong></header>${o ? bars(o) : ""}${RD.of(i) ? `<p class="gr-rd">${RD.say(i)}</p>` : ""}
        <dl><div><dt>Live</dt><dd>${a && a.run ? c(a.tot, pc(a.tot, 2)) : "–"}</dd></div><div><dt>Today</dt><dd>${a && a.run ? c(a.day, pc(a.day, 2)) : "–"}</dd></div>${no(v.y_5y) ? "" : `<div><dt>5 years, a year</dt><dd>${c(v.y_5y, pc(v.y_5y))}</dd></div>`}${no(v.lead_5y) ? "" : `<div><dt>To the S&P 500</dt><dd>${c(v.lead_5y, pc(v.lead_5y))}</dd></div>`}</dl>${s ? `<h4>Why</h4><ul>${s.up.map(side).join("")}</ul>${s.dn.length ? `<h4>Its weak side</h4><ul class="bad">${s.dn.slice(0, 1).map(side).join("")}</ul>` : ""}` : ""}</section>`; }).join("")}</div>`
      + `<div class="gr-2"><div>${sec("What changed", (Z.log || []).length ? [...Z.log].reverse().slice(0, 12).map(([t, a, b, x, y]) => `<div class="gd-l"><b>${esc(L.brief(L.name(a)))}</b><time>${L.when(t)}</time><p>${b ? `Took the place of ${esc(L.brief(L.name(b)))}, ${no(x) || no(y) ? "" : `${nf(x, 1)} points against ${nf(y, 1)}`}.` : `Came in with ${nf(x, 1)} points.`}</p></div>`).join("") : mt("Nothing has changed yet."))}</div>
      <div>${sec("How they are chosen", `<p>Every strategy gets up to 100 points for ${it(f.aspects.length)} things: ${f.areas.map(a => esc(a[1].toLowerCase())).join(", ")}. The best grade comes first. After that a strategy has to be good and also move differently from those already chosen.</p><p>A new one takes a place when it is clearly better, by at least 2 points. Real days count more and more: about ${it(100 * liveShare(20))}% of the grade after a month, ${it(100 * liveShare(60))}% after three months, never more than ${it(100 * f.live[0])}%. Day trading and portfolios can't enter.</p><p class="gr-w">A good grade is no promise. When the grade was tried on past years, it sorted only a little better than chance, and its first five did not beat the S&P 500 from 2024 on. The live results decide.</p>`)}</div></div>`;
  }
  const page = { draw(r) { r.innerHTML = `<div class="gr"></div>`; page.tick(r); }, tick(r) { const e = $(".gr", r); if (!e) return; put(e, top5()); L.watch(((F.grade || {}).five || { now: [] }).now.flatMap(i => { const a = acct(i); return a ? a.pos.map(p => p.s) : []; })); } };
  return { file, of, g, area, sheet, page, bars, acct, link, chg, fig, SOON, places, five: () => ((F.grade || {}).five || {}).now || [] };
})();
