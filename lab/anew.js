// LAB: every past test once more, with the rules as they are followed live: read inside the day, traded at once. File: again.json (bot/research/again.py).
const RT = (() => {
  const { esc, no, pc, it, c, F, need, put, name } = L, { mt, sec } = PT, $ = (q, r) => r.querySelector(q);
  const U = { sort: "n", down: 1, q: "", open: "" }, SIX = ["L0331", "D219", "L0038", "L0026", "L0022", "L0048"];
  const dur = s => s < 5400 ? `${Math.max(1, Math.round(s / 60))} minutes` : `${Math.round(s / 3600)} hours`, STEP = [["prices", "Prices of every day"], ["all", "All strategies"], ["exp", "All experiments"], ["done", "Finished"]];
  const rows = z => Object.entries({ ...z.six, ...z.rows }).filter(q => q[1].n && q[1].o).map(([id, q]) => ({ id, n: q.n.y, o: q.o.y, d: q.n.y - q.o.y, f: q.n.dd, t: q.n.t, q, nm: name(id) || id }));

  // after the strategies the engine repeats its experiments; how many are done comes with its status
  const exps = () => { const q = (F.status || {}).inside; return q && q.all ? q : null; };
  function head(z0) {
    const X = exps(), z = z0.stage === "done" && X && X.new < X.all ? { ...z0, stage: "exp" } : z0;
    const [a, b] = z.days || [0, 0], k = Object.keys(z.rows || {}).length, st = z.stage === "six" ? "prices" : z.stage, i = STEP.findIndex(s => s[0] === st), R = rows(z), up = R.filter(r => r.d > 0).length;
    const p = z.stage === "done" ? `${it(R.length)} strategies, ${it(b)} trading days. ${it(up)} of them earned more with instant buying and selling, ${it(R.length - up)} earned as much or more the old way.`
      : z.stage === "exp" ? (X.on ? `All ${it(R.length)} strategies are finished. ${it(X.new)} of ${it(X.all)} experiments are repeated with instant orders. Each one keeps its old result beside the new one.` : `All ${it(R.length)} strategies are finished. The experiments follow next.`)
      : z.stage === "all" ? `${it(k)} of ${it(z.n)} strategies are tested again${z.left ? `, about ${dur(z.left)} left` : ""}.`
      : `The test PC collects the 5-minute prices of all companies first: ${it(a)} of ${it(b)} trading days are ready.${z.stage === "six" ? " Your six strategies are being tested on them now." : ""}`;
    const w = z.stage === "all" ? k / (z.n || 1) : z.stage === "done" ? 1 : z.stage === "exp" ? X.new / X.all : b ? a / b : 0;
    return `<div class="hl"><h1>Every test again, with instant orders</h1><p>${p}</p></div><ol class="e2s">${STEP.map(([, t], n) => `<li class="${n < i || z.stage === "done" ? "ok" : n === i ? "on" : ""}"><i></i>${t}</li>`).join("")}</ol>`
      + (z.stage === "done" ? "" : `<div class="e2b"><u><i style="width:${(100 * w).toFixed(1)}%"></i></u><span><b>${z.stage === "exp" ? `Experiments: ${it(X.new)} of ${it(X.all)}` : `${Math.floor(100 * w)}%`}</b> updated ${L.when(z.stage === "exp" ? F.status.t : z.t)}</span></div>`);
  }
  const COLS = [["nm", "Strategy"], ["n", "Instant"], ["o", "Next morning"], ["d", "Difference"], ["f", "Worst fall"], ["t", "Trades"]];
  const more = (r, big) => `<div class="rtm">${big ? `<div class="rtl" data-line="${r.id}"></div>` : ""}<div class="rty">${Object.keys(r.q.n.yy).map(y => `<div><small>${y}</small><b>${c(r.q.n.yy[y], pc(r.q.n.yy[y], 0))}</b><i>${pc(r.q.o.yy[y], 0)}</i></div>`).join("")}</div><p class="mt">Large figure: instant. Small figure: next morning.${no(r.q.n.w) ? "" : ` Instant: ${Math.round(100 * r.q.n.w)}% of the trades won, held ${r.q.n.h} days on average.`}</p><button class="mr" data-open="${r.id}">Open the strategy</button></div>`;
  const table = (R, sort, k) => `<div class="rt"><div class="rtr hd">${COLS.map(([q, t]) => sort ? `<button data-s="${q}" class="${U.sort === q ? "on" : ""}">${t}</button>` : `<span>${t}</span>`).join("")}</div>${R.map(r => `<div class="rtr" data-rt="${k + r.id}"><span><b>${esc(r.nm)}</b><small>${r.id}</small></span><span>${c(r.n, pc(r.n, 1))}</span><span>${pc(r.o, 1)}</span><span>${c(r.d, pc(r.d, 1))}</span><span>${L.dn(r.f)}</span><span>${it(r.t)}</span></div>${U.open === k + r.id ? more(r, 1) : ""}`).join("")}</div>`;

  function tick(r) {
    need("again", 60); const z = F.again, e = $(".rtx", r); if (!e) return;
    const P = [...e.children]; if (!z) return put(P[0], `<div class="hl"><h1>Every test again, with instant orders</h1><p>It starts by itself on the test PC and only works while the market is closed. Its progress appears here.</p></div>`);
    const R = rows(z), six = SIX.map(id => R.find(q => q.id === id)).filter(Boolean), sp = z.spy ? ` The S&P 500 made ${pc(z.spy.y, 1)} a year over the same days, worst fall ${L.dn(z.spy.dd)}.` : "", any = Object.keys(z.rows || {}).length > 0;
    const A = any ? R.filter(q => !U.q || (q.id + " " + q.nm).toLowerCase().includes(U.q.toLowerCase())).sort((a, b) => (U.sort === "nm" ? b.nm.localeCompare(a.nm) : b[U.sort] - a[U.sort]) * U.down) : [];
    put(P[0], head(z));
    put(P[1], six.length ? sec("Your six strategies", `<p class="mt">Profit a year after costs, ${esc(z.from)} to ${esc(z.to)}.${sp}</p>` + table(six, 0, "a")) : "");
    P[2].hidden = !any; put(P[3], !any ? "" : A.length ? table(U.all ? A : A.slice(0, 60), 1, "b") + (A.length > 60 && !U.all ? `<button class="mr" data-all>Show all ${it(A.length)}</button>` : "") : mt("Nothing has this name."));
    const g = $(".rtl", e), o = g && R.find(q => q.id === g.dataset.line);
    if (o && g._k !== o.id + z.t) { g._k = o.id + z.t; L.lines(g, [{ n: "Instant", v: o.q.ln, col: "var(--up)", w: 2 }, { n: "Next morning", v: o.q.lo, col: "var(--past)" }, ...(z.ls && z.ls.length === o.q.ln.length ? [{ n: "S&P 500", v: z.ls, col: "var(--dim)" }] : [])], o.q.ln.map((_, i) => i), { h: 200, xl: () => "", xt: i => `Trading day ${it(10 * i + 1)}`, f: v => `$${v.toFixed(2)}` }); }
  }
  function draw(r) {
    r.innerHTML = `<div class="rtx"><div></div><div></div><div hidden><h3 class="h0">All strategies</h3><input class="rtq" placeholder="Name or number" autocapitalize="off" spellcheck="false"></div><div></div></div>`;
    const e = $(".rtx", r); $(".rtq", e).value = U.q; e.oninput = v => { if (v.target.matches(".rtq")) { U.q = v.target.value; tick(r); } };
    e.onclick = v => { const s = v.target.closest("[data-s]"), q = v.target.closest("[data-rt]"); if (s) { const k = s.dataset.s; U.down = U.sort === k ? -U.down : 1; U.sort = k; } else if (v.target.closest("[data-all]")) U.all = 1; else if (q) U.open = U.open === q.dataset.rt ? "" : q.dataset.rt; else return; tick(r); }; tick(r);
  }
  return { page: { draw, tick } };
})();
