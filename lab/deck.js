// THE OVERVIEW (his choice of 30 December 2026): the eclipse with the live galaxy inside the sun, five figures under it, the God Portfolio over a sunrise, the best and the worst of the day, his bot.
// Light letters on the sky and thin lines, no boxes. Profit is green and loss is red everywhere. The galaxy is the one of the page Galaxy: CH.sky() in chem.js.
const DK = (() => {
  const { esc, no, pc, it, us, cl, c, F, model, put } = L, $ = (q, r) => r.querySelector(q), PH = document.documentElement.classList.contains("ph");
  let root = null, sky = null, S = [], nid = 0;
  const num = (v, d = 2) => no(v) ? "–" : pc(v, d);

  // ---------- a soft line: the last point shines. S = [values, colour] ----------
  function curve(R, w, h, pad = 12) {
    R = R.filter(q => q[0].length > 1); if (!R.length || w < 40) return ""; const n0 = Math.max(...R.map(q => q[0].length)), all = R.flatMap(q => q[0]), lo = Math.min(...all), hi = Math.max(...all), k = hi - lo || 1, W = w - 16;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">` + R.map(([V, col]) => {
      if (V.length > 160) { const z = V.length / 160; V = Array.from({ length: 161 }, (_, i) => V[Math.min(V.length - 1, Math.round(i * z))]); }
      const P = V.map((v, i) => [i / (V.length - 1) * W + 2, pad + (hi - v) / k * (h - 2 * pad)]), n = P.length, s = n < 20 ? .17 : .12; let d = `M${P[0].map(v => v.toFixed(1))}`; for (let i = 0; i < n - 1; i++) { const a = P[i - 1] || P[i], b = P[i], e = P[i + 1], f = P[i + 2] || e; d += `C${[b[0] + (e[0] - a[0]) * s, b[1] + (e[1] - a[1]) * s, e[0] - (f[0] - b[0]) * s, e[1] - (f[1] - b[1]) * s, ...e].map(v => v.toFixed(1))}`; }
      if (!col) return `<path d="${d}" class="spl"/>`; const g = "ovl" + nid++, e = P[n - 1];
      return `<g class="${col}"><defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" x2="${w}" y1="0" y2="0"><stop class="s0"/><stop offset=".35" class="s1"/><stop offset="1" class="s2"/></linearGradient><filter id="${g}b" filterUnits="userSpaceOnUse" x="-60" y="-60" width="${w + 120}" height="${h + 120}"><feGaussianBlur stdDeviation="8"/></filter></defs><path d="${d}" fill="none" stroke="url(#${g})" stroke-width="7" opacity=".5" filter="url(#${g}b)"/><path d="${d}" fill="none" stroke="url(#${g})" stroke-width="2.4" stroke-linecap="round"/><circle cx="${e[0]}" cy="${e[1]}" r="11" class="ha"/><circle cx="${e[0]}" cy="${e[1]}" r="4.200" fill="#fff"/></g>`;
    }).join("") + "</svg>";
  }

  // ---------- the parts ----------
  const spOf = v => `<span>S&amp;P 500</span> ${no(v) ? "–" : c(v, pc(v, 2))}`;
  function sun() { const on = S.filter(q => !no(q.tot)), v = on.length ? on.reduce((a, q) => a + q.tot, 0) / on.length : null, sp = (model().spy || {}).tot; return F.shadow ? `<strong class="${cl(v)}">${num(v)}</strong><b>${on.length ? "Average strategy" : "They trade when New York opens"}</b><small>${spOf(on.length ? sp : null)}</small>` : `<b class="wt">${F.status ? "Reading the results" : "Waiting for the test PC"}</b>`; }
  function five() {
    const on = S.filter(q => !no(q.tot)), n = it(S.length), t0 = Date.now() / 1000 - 86400, D = V.archive().filter(q => q[1] > t0), up = D.filter(q => q[4] === "supported").length, T = (F.status || {}).totals || {}, P = PT.proven().length, W = PT.finds().filter(q => q.stage !== 2).length + PT.trials().length, one = (go, t, v, s, k = "") => `<button data-go="${go}"><span>${t}</span><strong class="${k}">${v}</strong><small>${s}</small></button>`;
    return one("str/rank/all", "In profit", it(on.filter(q => q.tot > .005).length), `of ${n} strategies`, "up") + one("str/rank/all", "In loss", it(on.filter(q => q.tot < -.005).length), `of ${n} strategies`, "dn") + one("str/rank/all", PH ? "Beat the S&amp;P 500" : "Better than the S&amp;P 500", it(on.filter(q => q.lead > 0).length), "strategies") + one("res/exp", "Tested in 24 hours", it(T.today ?? D.length), `${it(up)} ${up === 1 ? "was" : "were"} better`) + one("res/disc", "Discoveries", it(P), `${it(W)} more ${W === 1 ? "is" : "are"} promising`, "gdn");
  }
  function god(w) {
    const a = GD.acct("G002"); if (!a || !a.run) return [`<h2>God Portfolio</h2><p>It buys when the market opens next.</p>`, ""]; const sp = L.spySince(a.since), C = L.curve(a), E = (F.equity || {}).spy || [], b = E.filter(q => q[0] < a.since).pop(), P = b ? [b[1]] : []; let last = b && b[1]; if (b) C.slice(1).forEach(([d]) => { const q = E.find(z => z[0] === d); last = q ? q[1] : L.px("SPY") || last; P.push(last); });
    return [`<h2>God Portfolio</h2><strong class="${cl(a.tot)}">${num(a.tot)}</strong><p><b>${us(a.v)}</b> ${spOf(sp && sp.tot)}</p>`, curve([[P.map(v => v / P[0]), ""], [C.map(q => q[1] / C[0][1]), a.tot < 0 ? "ln" : "lu"]], w, PH ? 120 : 160)];
  }
  function days() {      // the best and the worst strategies of the day, twins with the same result only once
    const m = model(), B = S.filter(q => !no(q.now)).sort((a, b) => b.now - a.now), flat = sky && sky.flat, day = (F.shadow || {}).day, t = flat && day ? `on ${L.dm(day)}` : "today", uniq = A => { const seen = new Set(); return A.filter(q => { const k = q.now.toFixed(3) + "|" + q.fam; return seen.has(k) ? false : seen.add(k); }).slice(0, 5); };
    const list = (h, A) => `<section><h2>${h} ${t}</h2>${A.map(q => `<button data-go="${q.day ? "day" : "uni"}:${q.id}"><span>${esc(L.brief(q.name))}</span><b class="${cl(q.now)}">${pc(q.now, 2)}</b></button>`).join("") || `<p>No result yet.</p>`}</section>`; return list("Best", uniq(B.filter(q => q.now > 0))) + list("Worst", uniq(B.filter(q => q.now < 0).reverse()));
  }
  function bot(w) {
    const z = TB.two(), q = (z || {}).account, m = model(); if (!q || !q.last_close) return [`<h2>Your bot</h2><p>It has not reported yet.</p>`, ""];
    // while New York trades: today. Otherwise the last whole day, from close to close, without money that was paid in or out
    const ny = t => new Date(t * 1000).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), A = z.days || [], x = A[A.length - 1], y = A[A.length - 2], E = (F.equity || {}).spy || [], i = x ? E.findIndex(e => e[0] === x.day) : -1, last = !L.open() && x && y && !x.before, paid = last ? (z.flows || []).filter(f => f.date === x.day).reduce((n, f) => n + f.usd, 0) : 0;
    const d = last ? x.equity - y.equity - paid : q.equity - q.last_close, p = 100 * d / (last ? y.equity : q.last_close), sp = last ? i > 0 ? 100 * (E[i][1] / E[i - 1][1] - 1) : null : m.spy ? m.spy.day : null, C = z.curve || [], day = last ? x.day : C.length ? ny(C[C.length - 1][0]) : "", D = C.filter(e => ny(e[0]) === day).map(e => e[1]);
    return [`<h2>Your bot ${last ? `on ${L.dm(x.day)}` : "today"}</h2><strong class="${cl(p)}">${num(p)}</strong><p><b>${us(q.equity)}</b> ${spOf(sp)}</p>`, curve([[D, p < 0 ? "ln" : "lu"]], w, PH ? 110 : 160)];
  }
  // one quiet line, only when something needs a look
  function alarm() { const B = [...PT.state().filter(q => q[1] === "off").map(q => [q[0], q[2]]), ...PT.jobs().filter(j => j.bad).map(j => [j.k, j.t]), ...RD.sick().filter(q => q[2] === 2).map(q => [q[1], q[3]])], d = GD.goal(); return B.length ? `<button data-go="sys/state" class="dn">${esc(B[0][0])}: ${esc(B[0][1])}${B.length > 1 ? `, and ${it(B.length - 1)} more` : ""}</button>` : d && d.over ? `<button data-go="res/god">Engine 2.0 is ready for your decision</button>` : ""; }

  // ---------- the page ----------
  function open_(r) {
    if (sky) sky.stop(); root = r; r._v = ""; S = [];
    r.innerHTML = `<div class="eco"><section class="ecs"><i class="eci"></i><button class="ecc" data-go="gal" aria-label="Open the galaxy"><canvas></canvas></button><div class="eca"></div><div class="ecw"></div></section><section class="ecf"></section><section class="ecg" data-go="res/god"><i></i><div></div></section><div class="ecq" data-go="res/god"></div><section class="ecd"></section><section class="ecb" data-go="bot"><div></div><div></div></section></div>`;
    const start = () => { const o = $(".ecc canvas", r); sky = CH.sky(o); o._again = () => { const n = o.cloneNode(); o.replaceWith(n); setTimeout(() => { if (r.isConnected) { start(); sky.tick(); } }, 800); }; }; start();
    $(".ecb", r).onclick = e => { e.stopPropagation(); MP.go("str/rank/all"); };
  }
  function tick(r) {
    root = r; L.need("grade", 600); sky.tick(); S = sky.list; const w1 = $(".ecq", r).clientWidth, w2 = $(".ecb", r).lastChild.clientWidth; put($(".ecw", r), alarm()); put($(".eca", r), sun());
    const k = [L.ver, L.open(), w1, w2, S.length].join(); if (r._v === k) return; r._v = k; put($(".ecf", r), five()); const g = god(w1), b = bot(w2); put($(".ecg > div", r), g[0]); put($(".ecq", r), g[1]); put($(".ecd", r), days()); put($(".ecb", r).firstChild, b[0]); put($(".ecb", r).lastChild, b[1]);
  }
  // the same parts for the other look (obs.js), from its own list of strategies
  const parts = q => { sky = q; S = q.list; return { sun, five, god, days, bot, alarm }; };
  return { open: open_, tick, curve, parts, sky: () => sky };
})();
