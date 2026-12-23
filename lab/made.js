// LAB: how many strategies trade right now, counted account by account, and the ones the Lab made itself: ranked by what they do after their birth.
const MD = (() => {
  const { esc, no, pc, dn, it, us, c, cl, few, dm, F, model, put } = L, { mt, fg } = PT, PH = document.documentElement.classList.contains("ph"), $ = (q, r) => r.querySelector(q);
  const LS = L.LS, KEY = "lab_made", U = (() => { try { return JSON.parse(LS.getItem(KEY)) || {}; } catch (e) { return {}; } })(); U.by ||= "tot"; U.dir ||= -1;
  const D = /^D\d+$/, noon = d => Date.parse(d + "T12:00Z") / 1000;

  // ---------- the number: one account of its own = one strategy; combinations of them are portfolios ----------
  // null while a file is still on its way: rather no number than a wrong one
  function count() {
    const s = F.shadow, d = F["day/day"], away = L.bad["day/day"] === 404; if (!s || !d && !away) return null;
    const id = new Set([...s.rows.map(r => r[0].split("/")[0]), ...Object.keys(s.teams || {})]), dy = d ? d.rows.map(r => r[0]) : [], n = { base: 0, day: 0, made: 0, team: 0 };
    for (const k of id) k[0] === "L" ? n.base++ : D.test(k) ? n.made++ : n.team++; for (const k of dy) D.test(k) ? n.made++ : n.day++;
    return { ...n, all: n.base + n.day + n.made, t: Math.min(s.t, d ? d.t : s.t) };
  }
  const go = { base: PH ? 'data-nav="str"' : 'data-go="uni"', day: PH ? 'data-nav="day"' : 'data-go="day"', made: PH ? 'data-ch2="made"' : 'data-go="made"', team: PH ? 'data-nav="live"' : 'data-go="team"' };
  const number = () => { const n = count(); if (!n) return `<div class="mdn"><strong>…</strong><span>counting the strategies</span></div>`; const P = [["base", n.base, "from the start"], ["day", n.day, "day trading"], ["made", n.made, "made by the Lab"]].filter(p => p[1]);
    return `<div class="mdn"><strong>${n.all.toLocaleString("en-US")}</strong><span>strategies live now</span></div><div class="mdb" aria-hidden="true">${P.map(p => `<i class="k-${p[0]}" style="flex:${p[1]} 0 5px"></i>`).join("")}</div><div class="mdp">${P.map(p => `<button ${go[p[0]]}><i class="k-${p[0]}"></i><b>${p[1].toLocaleString("en-US")}</b><span>${p[2]}</span></button>`).join("")}</div>${n.team ? `<button class="mdt" ${go.team}>and ${few(n.team, "portfolio")} that combine them</button>` : ""}`; };

  // ---------- everything the Lab made ----------
  // the profit of an account since the morning of a day, so that a child and its original are compared over the same days
  function since(a, day) { if (!a || !a.since || no(a.tot)) return null; if (a.since >= day) return a.tot; const e = F.equity; if (!e) return null; let b = null; e.days.forEach((d, i) => { if (d < day) { let v = 0, ok = 1; for (const id of a.parts ? a.parts.map(p => p.id) : [a.id]) { const q = (e.v[id] || [])[i]; if (no(q)) { ok = 0; break; } v += q; } if (ok) b = v; } }); return 100 * (a.v / (b || a.start) - 1); }
  let R0 = null, rv = -1;
  function rows() {
    if (R0 && rv === L.ver) return R0; rv = L.ver; const m = model(), dt = DT.model(), out = [], seen = new Set(), names = Object.fromEntries(m.S.map(x => [x.name, x]));
    const add = (id, a, day) => { if (seen.has(id)) return; seen.add(id); const q = PT.any(id), ps = ((q || {}).parents || []).map(p => /^e\d+$/.test(p) ? "D" + p.slice(1) : names[p] ? names[p].id : null).filter(Boolean), pid = ps[0], pa = pid ? (m.by[pid] || {}).a || m.A[pid] || (m.T[pid] || {}).a : null, run = !!a && (day ? !!a.f || !!a.days : a.run);
      const born = a && a.since, sp = born ? L.spySince(born) : null, tot = run ? a.tot : null, po = run ? since(pa, born) : null, spy = run && sp ? sp.tot : null;
      out.push({ id, day, a, q, run, name: q ? q.name : day ? DT.name(id) : L.name(id), born, made: q && q.t || (born ? noon(born) : 0), stage: q ? q.trial ? 0 : q.stage : null, way: q && q.way, pid, pn: pid ? L.name(pid) : (q && q.parents || [])[0] || "", tot, today: run ? a.day : null, po, vo: no(po) ? null : tot - po, spy, vs: no(spy) ? null : tot - spy, n: a ? day ? a.f : a.fills : 0, dd: run ? a.dd : null, y: q ? q.y : null, lead: q ? (q.fair || {}).lead : null }); };
    Object.values(m.A).forEach(a => D.test(a.id) && add(a.id, a)); Object.values(m.T).forEach(t => D.test(t.id) && add(t.id, t.a)); if (dt) dt.A.forEach(a => D.test(a.id) && add(a.id, a, 1)); [...PT.finds(), ...PT.trials()].forEach(q => add("D" + q.id, null));
    return R0 = out;
  }
  const BY = { tot: ["Since created", r => r.tot, "Profit of its own $1,000 since the Lab created it"], today: ["Today", r => r.today], vo: ["To its original", r => r.vo, "Its profit minus the profit of the strategy it was made from, over the same days"], vs: ["To the S&P 500", r => r.vs, "Its profit minus the S&P 500, over the same days"], n: ["Orders", r => r.n], dd: ["Drop", r => r.dd, "Deepest fall of the live account"], y: ["Past test a year", r => r.y, "Profit a year from 2020 to 2026 on old prices"], made: ["Created", r => r.made] };
  const ranked = () => { const f = BY[U.by][1], A = rows(); return [...A].sort((a, b) => { const p = a.run ? f(a) : null, q = b.run ? f(b) : null; return no(p) && no(q) ? b.made - a.made : no(p) ? 1 : no(q) ? -1 : (p - q) * U.dir || (a.id < b.id ? -1 : 1); }); };
  const pts = v => no(v) ? "–" : c(v, pc(v, 2).replace("%", "")), at = r => PH ? r.day ? `data-day="${r.id}"` : `data-open="${r.id}"` : r.day ? `data-go="day:${r.id}"` : `data-go="disc:${r.id}"`;
  const LV = { 2: ["g2", "Strong discovery"], 1: ["g1", "Discovery"], 0: ["t1", "Promising"] }, tag = r => LV[r.stage] ? `<span class="rs ${LV[r.stage][0]}"><i></i>${LV[r.stage][1]}</span>` : "";
  const born = r => { if (!r.made) return ""; const d = Math.floor((Date.now() / 1000 - r.made) / 86400); return d < 1 ? `${L.age(r.made)} ago` : `${dm(r.made)}, ${few(d, "day")} ago`; };

  // one scale for all: the strategy, its original and the S&P 500 since its birth
  function scale(A) { const V = A.filter(r => r.run).flatMap(r => [r.tot, r.po, r.spy]).filter(v => !no(v)), a = Math.min(0, ...V), b = Math.max(0, ...V), w = b - a || 1; return v => (3 + 94 * (v - a) / w).toFixed(2); }
  const bar = (r, X) => !r.run ? `<div class="mdg off"></div>` : `<div class="mdg"${PH ? "" : ` data-tip="${esc(`${r.name}: ${pc(r.tot, 2)}${no(r.po) ? "" : `. Its original: ${pc(r.po, 2)}`}${no(r.spy) ? "" : `. S&P 500: ${pc(r.spy, 2)}`}`)}"`}><u class="z" style="left:${X(0)}%"></u>${no(r.spy) ? "" : `<u class="s" style="left:${X(r.spy)}%"></u>`}${no(r.po) ? "" : `<i class="l" style="left:${Math.min(X(r.po), X(r.tot))}%;width:${Math.abs(X(r.po) - X(r.tot)).toFixed(2)}%"></i><i class="o" style="left:${X(r.po)}%"></i>`}<i class="m ${cl(r.tot)}" style="left:${X(r.tot)}%"></i></div>`;
  const key = `<div class="lg mdk"><span><i class="m"></i>Made by the Lab</span><span><i class="o"></i>Its original</span><span><i class="s"></i>S&amp;P 500</span></div>`;

  const top = () => { const A = rows(), on = A.filter(r => r.run), t = ((F.status || {}).totals || {}).done, live = A.filter(r => r.a).length, O = on.filter(r => !no(r.vo)), Z = on.filter(r => !no(r.vs)), av = on.length ? on.reduce((a, r) => a + r.tot, 0) / on.length : null, days = Math.max(0, ...on.map(r => r.a.days));
    return [`<h1>${live ? `${few(live, "strategy").replace("strategys", "strategies")} made by the Lab` : "The Lab has made no strategy yet"}</h1><p>${t ? `The best of ${it(t)} experiments. ` : ""}Each trades its own $1,000 at live prices from the day it was created.${on.length && days < 20 ? ` ${days ? `The oldest has ${few(days, "closed day")}` : "This is their first day"}, so the order still says little.` : ""}</p>`,
      on.length ? fg([["Average since created", c(av, pc(av, 2)), "live"], ["In profit", `${it(on.filter(r => r.tot > 0).length)} of ${it(on.length)}`], ["Ahead of their original", O.length ? `${it(O.filter(r => r.vo > 0).length)} of ${it(O.length)}` : "–", "same days"], ["Ahead of the S&P 500", Z.length ? `${it(Z.filter(r => r.vs > 0).length)} of ${it(Z.length)}` : "–", "same days"]]) : ""]; };
  const from = r => r.pn ? `from ${esc(r.pn)}` : "";
  const phone = () => { const A = ranked(), X = scale(A); let k = 0; return A.map(r => `<div class="mdr${r.run ? "" : " off"}" ${at(r)}><header><em>${r.run ? ++k : "–"}</em><b>${esc(r.name)}</b><strong>${r.run ? /vo|vs/.test(U.by) ? pts(BY[U.by][1](r)) : U.by === "n" ? it(r.n) : U.by === "dd" ? dn(r.dd) : U.by === "y" ? c(r.y, pc(r.y)) : c(U.by === "today" ? r.today : r.tot, pc(U.by === "today" ? r.today : r.tot, 2)) : `<small>${r.a ? "no order yet" : "opens tonight"}</small>`}</strong></header>${bar(r, X)}<dl><div><dt>Today</dt><dd>${r.run ? c(r.today, pc(r.today, 2)) : "–"}</dd></div><div><dt>Original</dt><dd>${no(r.po) ? "–" : c(r.po, pc(r.po, 2))}</dd></div><div><dt>Orders</dt><dd>${it(r.n)}</dd></div><div><dt>Past, a year</dt><dd>${no(r.y) ? "–" : c(r.y, pc(r.y, 0))}</dd></div></dl><footer>${tag(r)}<span>${r.id} · ${born(r)}</span></footer></div>`).join(""); };
  const COLS = ["tot", "today", "vo", "vs", "n", "dd", "y", "made"];
  const table = () => { const A = ranked(), X = scale(A); let k = 0; return `<div class="mdh"><span></span><span>Strategy</span><span>Since it was created</span>${COLS.map(q => `<button data-by="${q}" class="${U.by === q ? "on " + (U.dir > 0 ? "a" : "z") : ""}"${BY[q][2] ? ` data-tip="${esc(BY[q][2])}"` : ""}>${BY[q][0]}</button>`).join("")}</div>${A.map(r => `<div class="mdl${r.run ? "" : " off"}" ${at(r)}><em>${r.run ? ++k : "–"}</em><div><b>${esc(r.name)}</b><span>${tag(r)}${r.id}${r.pn ? `, ${from(r)}` : ""}</span></div>${r.run ? bar(r, X) : `<div class="dim">${r.a ? "No order yet" : "Its account opens tonight"}</div>`}<span>${r.run ? c(r.tot, pc(r.tot, 2)) : "–"}</span><span>${r.run ? c(r.today, pc(r.today, 2)) : "–"}</span><span>${pts(r.vo)}</span><span>${pts(r.vs)}</span><span>${it(r.n)}</span><span>${r.run ? dn(r.dd) : "–"}</span><span>${no(r.y) ? "–" : c(r.y, pc(r.y, 0))}</span><span>${born(r).replace(/^.*, /, "")}</span></div>`).join("")}`; };

  const made = {
    draw(r) { r.innerHTML = `<div class="wx mdx"><div class="wk0"><div class="hl" id="dh"></div><div id="dn"></div></div>${PH ? `<div class="cps" id="dc"></div>` : ""}${key}<div id="dl"></div></div>`;
      r.onclick = e => { const b = e.target.closest("[data-by]"); if (!b) return; e.stopPropagation(); const k = b.dataset.by; U.dir = U.by === k && !PH ? -U.dir : -1; U.by = k; LS.setItem(KEY, JSON.stringify(U)); made.tick(r); }; },
    tick(r) { if (!$("#dh", r)) return; const A = rows(), h = top(); L.need("day/rules", 1800); put($("#dh", r), h[0]); put($("#dn", r), h[1]); if (PH) put($("#dc", r), ["tot", "today", "vo", "vs", "y"].map(k => `<button data-by="${k}" class="${U.by === k ? "on" : ""}">${BY[k][0]}</button>`).join("")); put($("#dl", r), A.length ? PH ? phone() : table() : mt("When an experiment beats its original it gets its own account and stands here.")); L.watch(A.flatMap(q => q.a ? q.a.pos.map(p => p.s) : [])); } };
  return { count, number, rows, made };
})();
