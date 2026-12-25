// LAB: the parts about the research engine that several pages use, for both layouts. Everything here comes from old prices, except the days on trial.
const RS = (() => {
  const { esc, no, pc, dn, it, cl, c, few, hm, dm, when, age, cap, F, model } = L, { res, mt, NO, kv, fg } = PT, PH = document.documentElement.classList.contains("ph");
  const $ = (q, r) => r.querySelector(q), $$ = (q, r) => [...r.querySelectorAll(q)], S = () => F.status, now = () => Date.now() / 1000, off = () => !S() || now() - S().t > 900;
  const toX = id => PH ? `data-x="${id}"` : `data-go="exp:${id}"`, toD = id => PH ? `data-open="D${id}"` : `data-go="disc:D${id}"`;
  const box = (h, body, cls = "", more = "") => `<section class="${cls}"><header><h3>${h}</h3>${more}</header>${body}</section>`, link = (t, v) => PH ? `<button class="mr" data-ch2="${v.p}">${t}</button>` : `<button class="mr" data-go="${v.w}">${t}</button>`;
  const old = q => (q.parents || []).map(n => model().S.find(x => x.name === n)).find(Boolean) || null, why = q => (q.why || q.reasons || []).map(k => NO[k] || k).join(", ");

  // ---------- running: the last known step, then an estimate that slows down ----------
  const part = r => { const f = r.total ? r.done / r.total : 0, t = off() ? 0 : Math.max(0, now() - S().t); return Math.min(.97, f + (1 - f) * .9 * (1 - Math.exp(-t / Math.max(r.left || 60, 8)))); };
  const left = r => { const s = (r.left || 0) - (off() ? 0 : now() - S().t); return !r.left ? "" : s < 8 ? "nearly done" : `about ${s < 90 ? Math.round(s) + " s" : Math.round(s / 60) + " min"} left`; };
  const run = (long) => { const s = S(); if (!s) return mt("The research engine has not reported yet."); if (!s.running.length) return mt((s.other || []).length ? cap(s.other[0].text) + "." : s.state === "resting" ? "Today's experiments are done. It goes on tomorrow." : "Choosing the next experiment.");
    return s.running.map(r => `<div class="ru"><b>${esc(L.brief(r.title))}</b>${long ? `<p>${esc(r.why)}</p>` : ""}<i class="pb"><u data-pr="${r.id}" style="width:${(100 * part(r)).toFixed(1)}%"></u></i><div class="ru2"><span>${esc(r.text)}${r.total > 1 ? `, ${it(r.done)} of ${it(r.total)}` : ""}</span><span data-lf="${r.id}">${left(r)}</span></div></div>`).join(""); };
  const prog = b => { const s = S(); if (!s) return; for (const r of s.running) { const u = $(`[data-pr="${r.id}"]`, b), t = $(`[data-lf="${r.id}"]`, b); if (u) u.style.width = (100 * part(r)).toFixed(1) + "%"; if (t) t.textContent = left(r); } };

  // ---------- the parts ----------
  // the last 48 hours, one bar per hour
  const hours = (h = 84) => { const s = S(); if (!s) return mt("No figures yet."); const H = s.hours.slice().reverse(), m = Math.max(4, ...H.map(q => q[0])), n = H.length, at = i => hm(s.t - (n - i) * 3600);
    return `<div class="hr" style="height:${h}px">${H.map(([a, y], i) => `<div data-tip="${at(i)} to ${at(i + 1)}: ${few(a, "experiment")}, ${y} better"><i style="height:${a ? Math.max(3, 100 * a / m).toFixed(1) : 0}%"><u style="height:${a ? (100 * y / a).toFixed(1) : 0}%"></u></i></div>`).join("")}</div><div class="hx">${[0, 12, 24, 36].map(i => `<span>${i === 0 ? "2 days ago" : at(i)}</span>`).join("")}<span>now</span></div>`; };
  const trial = q => { return `<div class="tr0" ${toD(q.head || q.id)}><div><b>${esc(L.brief(q.now || q.name))}</b><span>${PT.pts((q.fair || {}).lead, "spy")}</span></div><div class="ru2"><span>${esc(PT.shopOf(q.id))}</span><span>${q.n && !no(q.up) ? `${it(q.up)} of ${it(q.n)} helped` : ""}</span></div></div>`; };

  // ---------- one list of everything: every finished experiment, and what the accounts did ----------
  const KS = { yes: "y1", no: "n1", maybe: "m1", find: "g1", proven: "g2", trial: "t1", fell: "x1", fault: "x1" }, sign = k => `<span class="rs ${KS[k] || "o1"}"><i></i></span>`, RK = { supported: "yes", unclear: "maybe", rejected: "no", failed: "fault" };
  const TXT = { trial: "Promising", yes: "Better", maybe: "Unclear", no: "Rejected", find: "Discovery", proven: "Strong discovery" };
  const VS = /^(.*?): ([+-]\d+)% a year with a deepest drop of (\d+)%, against ([+-]\d+)% and (\d+)%/;      // "No improvement: +8% a year with a deepest drop of 34%, against +10% and 51% for X."
  let memo = "", list = [];
  function all(k) {
    const X = V.archive(), key = [k, X.length, X[0] && X[0][0], (S() || {}).t, (F.shadow || {}).t].join(); if (key === memo) return list; memo = key;
    const ids = new Set(X.map(q => q[0])), hist = X.map(q => { const st = q[8], tr = PT.onTrial(q[4], st, q[2]); return { t: q[1], w: "past", k: st === 2 ? "proven" : st === 1 ? "find" : tr ? "trial" : RK[q[4]] || "no", n: q[12] || q[3], x: q[5], e: q[0], hard: q[2] === "hard", fig: q[11] }; });
    const ev = V.feed(700).filter(e => e.w === "live" || !/^(begin|yes|no|maybe)$/.test(e.k) && !(/^(find|trial|proven)$/.test(e.k) && ids.has(e.e) && k !== "finds"));
    const A = [...hist, ...ev].filter(e => !k ? 1 : k === "res" ? !!e.n : k === "finds" ? /^(find|proven|trial|fell)$/.test(e.k) && !(e.n && ev.some(q => q.e === e.e && !q.n && q.k === e.k)) : k === "faults" ? e.k === "fault" : e.w === k).sort((a, b) => b.t - a.t);
    const T = new Date().toDateString(), Y = new Date(Date.now() - 864e5).toDateString(); let h = null; list = [];
    for (const e of A) { const d = new Date(e.t * 1000).toDateString(); if (!h || h.d !== d) list.push(h = { d, day: d === T ? "Today" : d === Y ? "Yesterday" : dm(e.t), n: 0, y: 0, o: 0 }); if (e.n) { h.n++; if (/^(yes|find|proven|trial)$/.test(e.k)) h.y++; } else h.o++; list.push(e); }
    return list;
  }
  const line = e => { if (e.day) return `<div class="dyh"><b>${e.day}</b><span>${[e.n ? few(e.n, "experiment") : "", e.n ? `${e.y} better` : "", e.o ? `${it(e.o)} other` : ""].filter(Boolean).join(", ")}</span></div>`;
    const m = e.n && VS.exec(e.x), tx = m ? m[1] : e.x, u = m ? `<em><s>${pc(+m[4], 0)}</s>${pc(+m[2], 0)}<small>a year</small></em><em><s>${dn(-m[5])}</s>${dn(-m[3])}<small>drop</small></em>` : "";
    return `<div class="ln0"${e.e ? " " + toX(e.e) : ""}><time>${hm(e.t)}</time>${sign(e.k)}<div><b>${esc(L.brief(e.n) || V.EVT[e.k] || e.k)}</b><p>${e.n ? `${e.hard && e.k === "yes" ? "Passed" : TXT[e.k] || V.EVT[e.k]}. ` : ""}${esc(tx)}${m ? "." : ""}</p></div>${u}</div>`; };

  // ---------- the best team of 3, and whether the way of choosing it works ----------
  const team3 = () => { L.need("practice", 1800); const q = F.practice; if (!q) return "";
    return `<section class="t3"><header><h3>Best team of 3 today</h3><span>by past prices until ${dm(Date.parse(q.until + "T12:00Z") / 1000)}</span></header><div class="t3m">${q.team.members.map(t => `<div ${PH ? `data-open="${t[0]}"` : `data-go="acc:${t[0]}"`}><b>${esc(t[1])}</b><span>${pc(t[2], 0)} a year, drop ${dn(t[3])}</span></div>`).join("")}</div>${fg([["Together a year", pc(q.team.past.y, 0), "since 2020, past test"], ["Deepest drop", dn(q.team.past.d)], ["S&P 500 fund", pc((F.board && F.board.spyfig || {}).y, 0), "a year"]])}<p class="dim">${q.works ? "Choosing this way has earned more than drawing by lot" : "Choosing from the past has not worked better than drawing by lot"}. <button class="mr" data-go="test/past">How well choosing works</button></p></section>`; };
  const choose = () => { L.need("practice", 1800); const q = F.practice; if (!q) return ""; const R = q.rows, B = R.find(r => r.id === q.best), lo = Math.min(0, ...R.map(r => r.learn.year)), span = Math.max(...R.map(r => r.learn.year)) - lo || 1, z = -100 * lo / span, C = q.cost || {};
    const ans = !q.works ? "Choosing from the past has not worked better than drawing by lot." : q.beats ? "The marked way of choosing earned more than teams drawn by lot, and usually more than an S&P 500 fund." : `The marked way of choosing earned more than teams drawn by lot, but it beat an S&P 500 fund in only ${it(B.learn.spy)}% of the starts until 2024.`;
    return `<section class="t3"><header><h3>Does choosing from the past work?</h3></header><p>${ans} At ${q.starts.length} moments since 2020 the Lab chose three strategies with only the prices known then, and held them for a year.</p>
      <div class="t3w"><div class="hd"><span></span><i></i><b>until 2024</b><b>exam</b></div>${R.map(r => `<div class="${r.id === q.best ? "on" : /^(lot|spy|own)$/.test(r.id) ? "cmp" : ""}" data-tip="${esc(`${r.name}: better than the lot in ${r.learn.lot}% of ${r.learn.n} starts, worst year ${pc(r.learn.worst, 0)}`)}"><span>${esc(r.name)}</span><i><u style="left:${Math.min(z, z + 100 * r.learn.year / span).toFixed(1)}%;width:${Math.max(.8, 100 * Math.abs(r.learn.year) / span).toFixed(1)}%"></u></i><b>${pc(r.learn.year, 0)}</b><b class="dim">${r.exam ? pc(r.exam.year, 0) : "–"}</b></div>`).join("")}</div>
      <p class="dim">Profit a year. ${q.ways} ways were compared, so the best one is partly luck. The exam starts only in 2025, with ${few(B.exam ? B.exam.n : 0, "start")}. Costs: ${C.orders >= C.need ? `${nf2(C.used)}% per trade, measured from your bot's ${it(C.orders)} orders` : `${nf2(C.used)}% per trade assumed; your bot's own cost is used after ${it(C.need)} orders (now ${it(C.orders)})`}.</p></section>`; };
  const nf2 = v => (+v).toFixed(2);

  // ---------- the machine ----------
  const machine = () => { const s = S(); if (!s) return ""; const t = s.totals, p = s.prices || {}; return kv([["Working at the same time", `${s.running.length} of ${s.workers}`], ["Working time in all", age(now() - t.sec)], ["Settings tried", it(t.settings)], ["Prices until", p.last ? dm(Date.parse(p.last + "T12:00Z") / 1000) : "–"], ["Stocks in the tests", p.gone ? `${it(p.stocks)}, ${it(p.gone)} of them vanished` : it(p.stocks)], ["Not finished", few(t.failed, "experiment")], ["In the luck check", few(t.tried, "setting"), "Everything the Lab ever tried"]]); };
  const FLT = [["", "All"], ["res", "Experiments"], ["finds", "Discoveries"], ["live", "Shadow accounts"], ["faults", "Faults"]];
  return { part, left, team3, choose, all, line, run, hours, machine, trial, prog, FLT, off };
})();
