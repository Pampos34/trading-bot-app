// LAB: every past test once more, with the rules as they are followed live: read inside the day, traded at once. File: again.json (bot/research/again.py).
const RT = (() => {
  const { esc, no, pc, it, c, F, need, put, name, model } = L, { mt, sec } = PT, $ = (q, r) => r.querySelector(q);
  const U = { q: "", bot: 0 }, PH = document.documentElement.classList.contains("ph");
  const dur = s => s < 5400 ? `${Math.max(1, Math.round(s / 60))} minutes` : `${Math.round(s / 3600)} hours`, STEP = [["prices", "Prices of every day"], ["all", "All strategies"], ["exp", "All experiments"], ["done", "Finished"]];
  const rows = z => Object.entries({ ...z.six, ...z.rows }).filter(q => q[1].n && q[1].o).map(([id, q]) => ({ id, n: q.n.y, o: q.o.y, d: q.n.y - q.o.y, f: q.n.dd, g: q.o.dd, t: q.n.t, w: q.n.w, h: q.n.h, b: (q.b4 || {}).y ?? null, q, nm: name(id) || id }));

  // after the strategies the engine repeats its experiments; how many are done comes with its status
  const exps = () => { const q = (F.status || {}).inside; return q && q.all ? q : null; };
  function head(z0) {
    const X = exps(), z = z0.stage === "done" && X && X.new < X.all ? { ...z0, stage: "exp" } : z0;
    const [a, b] = z.days || [0, 0], k = Object.keys(z.rows || {}).length, st = z.stage === "six" ? "prices" : z.stage, i = STEP.findIndex(s => s[0] === st), R = rows(z), up = R.filter(r => r.d > 0).length;
    const p = z.stage === "done" ? `${it(R.length)} strategies, ${it(b)} trading days. ${it(up)} of them earned more with instant buying and selling, ${it(R.length - up)} earned as much or more the old way.`
      : z.stage === "exp" ? (X.on ? `All ${it(R.length)} strategies are finished. ${it(X.new)} of ${it(X.all)} experiments are repeated with instant orders. Each one keeps its old result beside the new one.` : `All ${it(R.length)} strategies are finished. The experiments follow next.`)
      : z.stage === "all" ? `${it(k)} of ${it(z.n)} strategies are tested again${z.left ? `, about ${dur(z.left)} left` : ""}.`
      : `The test PC collects the 5-minute prices of all companies first: ${it(a)} of ${it(b)} trading days are ready.${z.stage === "six" ? " The strategies of your bot are being tested on them now." : ""}`;
    const w = z.stage === "all" ? k / (z.n || 1) : z.stage === "done" ? 1 : z.stage === "exp" ? X.new / X.all : b ? a / b : 0;
    return `<div class="hl"><h1>Every test again, with instant orders</h1><p>${p}</p></div><ol class="e2s">${STEP.map(([, t], n) => `<li class="${n < i || z.stage === "done" ? "ok" : n === i ? "on" : ""}"><i></i>${t}</li>`).join("")}</ol>`
      + (z.stage === "done" ? "" : `<div class="e2b"><u><i style="width:${(100 * w).toFixed(1)}%"></i></u><span><b>${z.stage === "exp" ? `Experiments: ${it(X.new)} of ${it(X.all)}` : `${Math.floor(100 * w)}%`}</b> updated ${L.when(z.stage === "exp" ? F.status.t : z.t)}</span></div>`);
  }
  let R0 = [], rt = null; const list = z => { const k = z.t + ":" + Object.keys(z.rows || {}).length + model().S.length; if (rt !== k) { rt = k; R0 = rows(z); } return R0; };
  const fig = (k, d = 1) => x => `<b style="color:${TB.tone("rt" + k, () => R0.map(q => q[k]), x[k])}">${pc(x[k], d)}</b>`;
  const C = { nm: ["Strategy", 0, x => `${TB.star("rtn", () => R0.map(q => q.n), x.n)}<b>${esc(L.brief(x.nm))}</b>${PH ? `<small>${x.id} ${TB.mark(x.id)}</small>` : `${TB.mark(x.id)}<small>${x.id}</small>`}`, x => x.nm.toLowerCase()],
    n: ["Instant", 84, fig("n"), x => x.n, "Profit a year after costs, bought and sold at once"], o: ["Next morning", 104, fig("o"), x => x.o, "Profit a year after costs, bought and sold the next morning at 9:40 New York time"], d: ["Difference", 92, fig("d"), x => x.d, "Instant minus next morning, in % a year"], f: ["Worst fall", 88, x => L.dn(x.f), x => x.f, "Deepest fall with instant orders"], g: ["Worst fall, morning", 136, x => L.dn(x.g), x => x.g, "Deepest fall with orders of the next morning"], t: ["Trades", 70, x => it(x.t), x => x.t], w: ["Won", 60, x => no(x.w) ? "–" : L.dn(100 * x.w), x => x.w, "Trades that made money"], b: ["Before the repair", 122, x => pc(x.b, 1), x => x.b, "Profit a year that this test showed before the tests were repaired"], h: ["Days held", 82, x => no(x.h) ? "–" : L.nf(x.h, 1), x => x.h, "How long a stock is held on average"] };

  // inside a strategy: both ways of trading, as lines, year by year
  function sheet(id) {
    need("again", 900); const z = F.again; if (!z) return mt("Reading the retest…"); const r = list(z).find(q => q.id === id); if (!r) return mt("This strategy has not been tested again yet.");
    const row = (t, a, b, f) => `<div><span>${t}</span><b>${f(a)}</b><span>${f(b)}</span></div>`, win = v => no(v) ? "–" : L.dn(100 * v), y = v => c(v, pc(v, 1));
    return sec("Instant or next morning", `<p class="mt">${esc(L.dy(z.from))} to ${esc(L.dy(z.to))}, after costs.${z.spy ? ` The S&P 500 made ${pc(z.spy.y, 1)} a year, worst fall ${L.dn(z.spy.dd)}.` : ""}</p><div class="rtl" data-line="${id}"></div><div class="tb rt3 noso"><div class="hd"><span></span><b>Instant</b><span>Next morning</span></div>${row("Profit a year", r.n, r.o, y)}${row("Worst fall", r.f, r.g, L.dn)}${row("Trades", r.t, r.q.o.t, it)}${row("Trades won", r.w, r.q.o.w, win)}</div>${r.q.b4 ? `<p class="mt">Before the tests were repaired, this one showed ${pc(r.q.b4.y, 1)} a year with instant orders and a worst fall of ${L.dn(r.q.b4.dd)}${r.q.b4.o ? `, and ${pc(r.q.b4.o.y, 1)} with orders of the next morning` : ""}.</p>` : ""}`)
      + sec("Year by year", `<div class="tb rt3"><div class="hd"><span>Year</span><b>Instant</b><span>Next morning</span></div>${Object.keys(r.q.n.yy).map(k => row(k, r.q.n.yy[k], r.q.o.yy[k], y)).join("")}</div>`);
  }
  function paint(e) { const g = $(".rtl", e), z = F.again, o = g && z && list(z).find(q => q.id === g.dataset.line); if (!o || !g.clientWidth || g._k === o.id + z.t + g.clientWidth) return; g._k = o.id + z.t + g.clientWidth; L.lines(g, [{ n: "Instant", v: o.q.ln, col: "var(--up)", w: 2 }, { n: "Next morning", v: o.q.lo, col: "var(--past)" }, ...(z.ls && z.ls.length === o.q.ln.length ? [{ n: "S&P 500", v: z.ls, col: "var(--dim)" }] : [])], o.q.ln.map((_, i) => i), { h: 200, xl: () => "", xt: i => `Trading day ${it(10 * i + 1)}`, f: v => `$${v.toFixed(2)}` }); }

  function tick(r) {
    need("again", 60); const z = F.again, e = $(".rtx", r); if (!e) return; const P = [...e.children]; if (!z) return put(P[0], `<div class="hl"><h1>Every test again, with instant orders</h1><p>It starts by itself on the test PC and only works while the market is closed. Its progress appears here.</p></div>`);
    const R = list(z), q = U.q.trim().toLowerCase(), A = R.filter(x => (!q || (x.id + " " + x.nm).toLowerCase().includes(q)) && (!U.bot || TB.bot(x.id)));
    put(P[0], head(z)); P[1].hidden = !R.length; put($(".rtc", r), [[0, `All ${it(R.length)}`], [1, "My bot"]].map(([k, t]) => `<button data-rb="${k}" class="${U.bot === k ? "on" : ""}">${t}</button>`).join("")); put($(".rtp", r), `Profit a year after costs, ${esc(L.dy(z.from))} to ${esc(L.dy(z.to))}.${z.spy ? ` The S&P 500 made ${pc(z.spy.y, 1)} a year, worst fall ${L.dn(z.spy.dd)}.` : ""}`);
    if (R.length) TB.list(P[2], { key: "again", C, set: ["nm", "n", ...(R.some(x => !no(x.b)) ? ["b"] : []), "o", "d", "f", "g", "t", "w", "h"], rows: A, def: ["n", -1], go: x => "again:" + x.id, none: "Nothing has this name." });
  }
  function draw(r) {
    r.innerHTML = `<div class="rtx"><div></div><div class="rtb" hidden><p class="mt rtp"></p><div class="cps rtc"></div><input class="rtq" placeholder="Name or number" autocapitalize="off" spellcheck="false"></div><div></div></div>`;
    const e = $(".rtx", r); $(".rtq", e).value = U.q; e.oninput = v => { if (v.target.matches(".rtq")) { U.q = v.target.value; tick(r); } }; e.addEventListener("click", v => { const b = v.target.closest("[data-rb]"); if (b) { U.bot = +b.dataset.rb; tick(r); } }); tick(r);
  }
  return { page: { draw, tick }, sheet, paint, has: id => { const z = F.again; return !z || !!((z.rows || {})[id] || (z.six || {})[id]); } };
})();
