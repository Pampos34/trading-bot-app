// LAB: the first page of Research. The God Portfolio (Engine 2.0 picks everything in it by itself), what the engine does now, its newest strategies and its
// exam. Its strategies stand in the list of all strategies too (list.js). Files: god.json (its decisions), shadow.json (the live accounts), years.json (the test).
const GD = (() => {
  const { esc, no, pc, dn, nf, us, ud, it, c, few, dm, F, need, put, model } = L, { mt, sec, kv, fg } = PT, PH = document.documentElement.classList.contains("ph"), $ = (q, r) => r.querySelector(q);
  const U = { all: 0, fast: 0, who: "G002", by: "v", many: 0 }, GOD = "G002", TWIN = "G003", DAYS = 20, at = id => `data-go="acc:${id}"`;
  const z = () => { need("god", 90); return F.god; }, acct = id => model().A[id] || null, S = id => ((F.god || {}).strategies || {})[id] || null, X = id => /^X\d+$/.test(id) ? S(id) : null, mix = id => ((F.god || {}).mixes || {})[id] || null;

  // ---------- 1 the two portfolios, side by side ----------
  const WHO = { G002: "With Claude", G003: "Without Claude" }, who = id => id === GOD ? "with Claude" : "without Claude", chosen = () => acct(U.who) ? U.who : GOD, trading = () => !!((F.shadow || {}).clock || {}).open;
  // your bot: the strategies Bot 2.0 trades with now, in equal parts, by their accounts here
  const mine = since => { const V = TB.six().map(i => MD.since((model().by[i] || {}).a || model().A[i], since)).filter(v => !no(v)); return V.length ? V.reduce((a, b) => a + b, 0) / V.length : null; };
  const $$ = v => c(v, ud(v)), up = A => A.filter(q => q.usd > 0).length;
  function card(id) {
    const a = acct(id), on = chosen() === id; if (!a) return "";
    return `<button data-gw="${id}" class="${on ? "on" : ""}" aria-pressed="${on}"><span>${WHO[id]}</span><strong>${us(a.v)}</strong>${a.run ? `<div><b>${$$(a.usd)}</b><b>${c(a.tot, pc(a.tot, 2))}</b></div><small>Today ${no(a.day) ? "–" : c(a.day, pc(a.day, 2))}</small><small>${few(a.pos.length, "stock")}, ${it(up(a.pos))} in profit</small>` : `<small>Buys when the market opens next</small>`}</button>`;
  }
  function hero(g) {
    const id = chosen(), a = acct(id), run = a && a.run, sp = run ? L.spySince(a.since) : null, own = run ? mine(a.since) : null, mo = run ? MD.since(acct("X000"), a.since) : null, W = [["S&P 500", sp && sp.tot], ["Your bot's strategies", own], ["Simple momentum", mo]].filter(q => !no(q[1]));
    const G = acct(GOD), n = G ? G.days : 0, gs = G && G.run ? L.spySince(G.since) : null, lead = gs ? G.tot - gs.tot : null, first = a && a.since || null;
    return `<div class="gd-h"><h2>The God Portfolio</h2><p>${run ? `Engine 2.0 picks every strategy in both. In one of them Claude may hold back or strengthen a choice once a day. Play money, since ${dm(a.since)}. ${trading() ? "Prices are live." : "The market is closed, so these are the last prices."}` : !g ? "Engine 2.0 will pick every strategy in it by itself, with play money at live prices. It is being prepared now." : `Engine 2.0 picked every strategy in it by itself. It buys for the first time ${first ? `on ${dm(first)} at 16:40` : "when the market opens next"}, with play money at live prices.`}</p>
      ${acct(GOD) ? `<div class="gd-two">${card(GOD)}${card(TWIN)}</div>` : `<div class="gd-v"><strong>$1,000</strong></div>`}
      ${run ? `<div class="chart" data-c="live"></div>` : ""}${W.length ? `<div class="gd-w"><span>Over the same days</span><div><span>${WHO[id]}</span><b>${c(a.tot, pc(a.tot, 2))}</b></div>${W.map(([k, v]) => `<div><span>${k}</span><b>${c(v, pc(v, 2))}</b></div>`).join("")}</div>` : ""}
      <div class="gd-g"><h3>The goal: beat the S&P 500 by a lot, live</h3><div class="gd-d" aria-hidden="true">${Array.from({ length: DAYS }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>
      <p>${n >= DAYS ? `${it(n)} trading days are done.` : n ? `Day ${n} of ${DAYS}.` : `The first ${DAYS} trading days begin with its first purchase.`} ${!no(lead) && n ? `With Claude it is ${lead >= 0 ? "ahead" : "behind"} by ${nf(Math.abs(lead), 1)}% so far${n < DAYS ? ", still too early to judge" : ""}. ` : ""}${n < DAYS ? "Then you decide whether your bot switches to it." : "You can decide whether your bot switches to it."}</p></div></div>`;
  }
  // ---------- 2 every stock it has bought ----------
  const ORD = { v: ["Biggest", p => p.v], usd: ["Most earned", p => p.usd], low: ["Most lost", p => -p.usd], d: ["Today", p => p.d] };
  function stocks() {
    const id = chosen(), a = acct(id), o = acct(id === GOD ? TWIN : GOD); if (!a || !a.run) return "";
    const f = ORD[U.by][1], A = [...a.pos].sort((x, y) => f(y) - f(x) || (x.s < y.s ? -1 : 1)), N = PH ? 10 : 14, H = new Set(o ? o.pos.map(p => p.s) : []), sum = A.reduce((n, p) => n + p.usd, 0), V = A.reduce((n, p) => n + p.v, 0), diff = A.filter(p => !H.has(p.s)).length;
    return sec(`What it has bought, ${who(id)}`, A.length ? `<p class="mt">${few(A.length, "stock")} worth ${us(V)}, and ${us(a.cash)} in cash. Profit of these stocks together: ${$$(sum)}.${o && o.run ? diff ? ` ${it(diff)} of them ${diff === 1 ? "is" : "are"} not in the other portfolio.` : " The other portfolio has all of these stocks too." : ""}</p>
      <div class="gd-o">${Object.entries(ORD).map(([k, q]) => `<button data-gb="${k}" class="${U.by === k ? "on" : ""}" aria-pressed="${U.by === k}">${q[0]}</button>`).join("")}</div>
      <div class="gd-p hd"><span>Stock</span><span>Worth</span><span>Today</span><span>Profit</span></div>${A.slice(0, U.many ? A.length : N).map(p => `<div class="gd-p" data-go="stock:${esc(p.s)}"><div><b>${esc(p.s)}</b><small>${PH ? "" : "Paid "}${us(p.paid)}, now ${us(p.x)}</small></div><span>${us(p.v)}</span><span>${c(p.d, pc(p.d, 1))}</span><div><b>${$$(p.usd)}</b><small>${c(p.pl, pc(p.pl, 1))}</small></div></div>`).join("")}${A.length > N ? `<button class="mr" data-gm>${U.many ? "Fewer" : `Show all ${it(A.length)} stocks`}</button>` : ""}` : mt("It holds no stock now."));
  }
  // everything it holds in one list: [id, part, speed]; until 24 December simple momentum and the fund had places of their own
  // raw: without what Claude said
  const parts = (g, raw) => { const P = g.god.parts || [1, 0, 0], sp = new Set(g.god.members.filter(m => m.speed).map(m => m.id)), M = !raw && g.real ? g.real : g.god.members.map(m => [m.id, m.part]); return [...M.map(m => [m[0], m[1], sp.has(m[0]) ? 1 : 0]).sort((a, b) => a[2] - b[2]), ...(P[1] > .005 ? [["X000", P[1], 1]] : [])]; };
  function holds(g) {
    const id0 = chosen(), A0 = acct(id0), M = parts(g, id0 === TWIN), fund = (g.god.parts || [])[2] || 0, own = M.filter(m => !m[2]), fast = M.filter(m => m[2]), sum = A => A.reduce((n, m) => n + m[1], 0), run = (A0 || {}).run;
    const live = (id, w) => { const r = run ? MD.since(acct(id), A0.since) : null; return no(r) ? null : { r, usd: A0.start * w * r / 100 }; };
    const row = ([id, part, sp]) => { const v = live(id, part); return `<div class="gd-r" ${acct(id) ? at(id) : ""}><i class="k${sp}"></i><b>${esc((S(id) || {}).name || id)}</b><span>${dn(100 * part)}</span><strong>${v ? `${c(v.usd, ud(v.usd))}<small>${c(v.r, pc(v.r, 1))}</small>` : "–"}</strong></div>`; };
    const L1 = fast.map(m => live(m[0], m[1])).filter(Boolean), earned = L1.length ? L1.reduce((n, v) => n + v.usd, 0) : null, many = fast.length > 1;
    return sec(run ? `Its strategies, ${who(id0)}` : "What it buys", `<div class="gd-b" aria-hidden="true">${M.map(m => `<i class="k${m[2]}" style="flex:${m[1]}"></i>`).join("")}${fund > .005 ? `<i class="k2" style="flex:${fund}"></i>` : ""}</div><div class="gd-r hd"><i></i><span>Strategy</span><span>Money</span><span data-tip="About what the strategy earned or lost here: the live result of its own account over the same days, on its present part of the money">Earned</span></div>${own.map(row).join("")}`
      + (many ? `<div class="gd-r" data-gf role="button" aria-expanded="${!!U.fast}"><i class="k1"></i><b>Momentum at ${fast.length} speeds<em>${U.fast ? "Hide" : "Show all"}</em></b><span>${dn(100 * sum(fast))}</span><strong>${no(earned) ? "–" : c(earned, ud(earned))}</strong></div>${U.fast ? `<div class="gd-in">${fast.map(row).join("")}</div>` : ""}` : fast.map(row).join(""))
      + (fund > .005 ? `<div class="gd-r"><i class="k2"></i><b>S&P 500 fund</b><span>${dn(100 * fund)}</span><strong></strong></div>` : "")
      + (many ? `<p class="mt">The engine picks from every strategy in the Lab, and nothing has a fixed place. Half of the money follows the strongest stocks, measured over 3 to 18 months.</p>` : ""));
  }
  // ---------- 3 now ----------
  const KIND = { in: "Joined", out: "Left", money: "Money", look: "Review", new: "Invented", claude: "Claude" };
  function now(g) {
    const n = g.now || {}, old = n.t && Date.now() / 1000 - n.t > 5400, share = n.n && !old ? n.i / n.n : null, wait = !n.what || old || /^Waiting/.test(n.what);
    return sec("What the engine is doing", `<div class="gd-n"><b>${wait ? "Waiting for tonight's closing prices" : esc(n.what)}</b>${no(share) ? "" : `<span>${it(n.i)} of ${it(n.n)}</span><u><i style="width:${(100 * share).toFixed(1)}%"></i></u>`}<p>Every evening it checks each member. Every week it invents new strategies. Every quarter its best ones must pass every check again.</p></div>${(g.log || []).slice(0, PH ? 4 : 6).map(([t, k, w]) => `<div class="gd-l"><time>${L.when(t)}</time><b>${KIND[k] || L.cap(k)}</b><p>${esc(w)}</p></div>`).join("")}`);
  }
  // ---------- Claude's look, once a day ----------
  const WORD = { block: "No money", less: "Less money", more: "More money" };
  function second(g) {
    if (!g.advice) return "";
    const A = g.advice, q = A[0], a = acct(GOD), b = acct(TWIN), both = a && b && a.run && b.run, on = q && (g.real || []).some(([i, w]) => { const m = g.god.members.find(x => x.id === i); return !m || Math.abs(m.part - w) > .0006; });
    return sec("Claude's daily look", (q ? `<div class="gd-l gd-a"><b>${q.items.length ? few(q.items.length, "change") : "No changes"}</b><time>${dm(q.day)}</time><p>${esc(q.text)}</p></div>${q.items.map(x => `<div class="gd-l gd-a"><b>${esc((S(x.id) || {}).name || x.id)}</b><time>${WORD[x.do] || ""}</time><p>${esc(x.why)}</p></div>`).join("")}${q.items.length && !on ? `<p class="mt">These changes are over. The engine's own division is in force.</p>` : ""}` : mt("The first look comes at 14:30 on the next trading day."))
      + (both ? `<div class="gd-w"><span>Does it help?</span><div><span>With Claude</span><b>${c(a.tot, pc(a.tot, 2))}</b></div><div><span>Without Claude</span><b>${c(b.tot, pc(b.tot, 2))}</b></div></div>` : "")
      + `<p class="mt">Before every opening Claude checks what the engine cannot see, such as news and wrong prices. It can only hold back or strengthen what the engine chose. The same portfolio without Claude runs beside it, so you can see if this helps.</p>`);
  }
 // ---------- the diary: what it learned ----------
  function learned(g) {
    const A = [...(g.god.lessons || [])].reverse(), m = g.god.market; if (!A.length && !m) return "";
    return sec("What it has learned", (A.length ? A.slice(0, U.all ? 60 : 3).map(q => `<div class="gd-l"><b>${q.id ? esc((S(q.id) || {}).name || q.id) : "The portfolio"}</b><time>${dm(q.day)}</time><p>${esc(q.text)}</p></div>`).join("") : mt("The first lesson comes at the end of its first week, and one more whenever a strategy leaves.")) + (A.length > 3 ? `<button class="mr" data-gl>${U.all ? "Fewer" : "All lessons"}</button>` : ""));
  }
  const say = m => `${m.name} market. The S&P 500 is ${Math.abs(m.above) < .5 ? "right at" : `${dn(Math.abs(m.above))} ${m.above >= 0 ? "above" : "below"}`} its 200-day average and moved ${pc(m.month, 1)} in a month. It swings ${dn(m.swings)} a year${no(m.wide) ? "" : `, and ${dn(m.wide)} of all stocks are above their own average`}.`;
  const SPEED = "It buys the strongest stocks. Nobody knows in advance which speed will work best, so the engine uses several at once with equal parts. In its tests this earned more than any choice between them made in advance.", did = v => sec("What it did for the portfolio", v ? fg([["Earned", c(v.usd, ud(v.usd)), few(v.days, "trading day")], ["Its result", c(v.r, pc(v.r, 1)), `S&P 500 ${pc(v.spy, 1)}`], ["Expected", no(v.want) ? "–" : pc(v.want, 1), "by its past"]]) : mt("The first figure comes after its first closed day."));
  function why(id) {
    const s = S(id), k = s && s.case, g = F.god.god, m = [...g.members, g.mom].find(q => q && q.id === id), v = m && m.live, L = (g.lessons || []).filter(q => q.id === id); if (!k) return id === "X000" ? sec("Why it is in the God Portfolio", `<p>${SPEED}</p>`) : m && m.speed ? sec("Why it is in the God Portfolio", `<p>${SPEED}</p>`) + did(v) : "";
    const out = m ? did(v) : "";
    return out + sec(m ? "Why the engine chose it" : "Why the engine considers it", `<ol class="gd-y">${k.why.map(w => `<li>${esc(w)}</li>`).join("")}</ol>`, `<time>${dm(k.day)}</time>`) + sec("What it looked at", `<p class="mt">Lead over the S&P 500 fund a year, in the past, under harder conditions.</p><div class="gd-c">${k.checks.map(([t, q]) => `<div><span>${esc(L0(t))}</span><b>${c(q, pc(q, 0))}</b></div>`).join("")}<div><span>Years ahead of the fund</span><b>${dn(k.years)}</b></div><div><span>Deepest fall in bad luck</span><b>${dn(Math.abs(k.worst))}</b></div><div><span>Trades to judge by</span><b>${it(k.trades)}</b></div></div>`)
      + sec("The market on that day", `<p>${esc(say(k.market))}${no(k.here) ? "" : ` In such markets it made ${pc(k.here, 0)} a year in the past.`}</p><p class="mt">Written down to learn from. Choosing by the kind of market was tested and earned less, so it does not decide.</p>`) + (L.length ? sec("What the engine learned from it", L.map(q => `<p>${esc(q.text)}</p>`).join("")) : "");
  }
  const L0 = t => L.cap(t);
  // ---------- 4 newest strategies ----------
  function newest(g) {
    const mem = new Set(g.god.members.map(m => m.id)), A = (g.god.next || []).filter(i => S(i) && !mem.has(i)).slice(0, 3);
    return A.length ? sec("Next in line for a place", A.map(i => { const s = S(i), p = s.past || {}; return `<div class="gd-s" ${acct(i) ? at(i) : ""}><b>${esc(s.name)}</b>${p.c ? L.spark(p.c, 64, 22) : ""}<strong>${c(p.y, pc(p.y))}</strong></div>`; }).join("") + `<p class="mt">Profit a year since 2017 on old prices. The S&P 500 made ${pc((S(A[0]).past || {}).spy)}.</p>`, `<button class="mr" data-go="str/rank/god">All of its strategies</button>`) : "";
  }
  // ---------- 5 the exam ----------
  function exam() {
    need("years", 300); const y = F.years, x = y && y.exam; if (!x) return y ? sec("The exam of the engine", mt("It is still running."), `<button class="mr" data-go="two">Watch it</button>`) : "";
    const R = [["Simple momentum", x.mom], ["God Portfolio", x.free, 1], ["Engine 2.0", x.two, no(x.free) ? 1 : 0], ["Engine before", x.today], ["S&P 500", x.spy]].filter(r => !no(r[1])).sort((a, b) => b[1] - a[1]), m = Math.max(...R.map(r => Math.abs(r[1])));
    return sec("The exam: 2024 until today", `<div class="gd-e">${R.map(([k, v, me]) => `<div class="${me ? "me" : ""}"><span>${k}</span><u><i style="width:${(100 * Math.max(0, v) / m).toFixed(1)}%"></i></u><b>${pc(v)}</b></div>`).join("")}</div><p class="mt">Profit a year with costs, on years it had never seen, the average of ${few(x.of, "run")}. It was better than the engine before in ${x.won} of them.</p>`, `<button class="mr" data-go="two">The whole test</button>`);
  }
  const page = {
    draw(r) { r.innerHTML = `<div class="gd"><div id="g0"></div><section id="g1"></section><div id="g6"></div><div id="g5"></div><div id="g2"></div><div id="g3"></div><div id="g4"></div></div>`; r._g = ""; r.onclick = e => { if (LG.click(e)) page.tick(r); if (e.target.closest("[data-gl]")) { U.all = !U.all; page.tick(r); } if (e.target.closest("[data-gf]")) { U.fast = !U.fast; page.tick(r); } const w = e.target.closest("[data-gw]"), o = e.target.closest("[data-gb]"); if (w) { U.who = w.dataset.gw; U.many = 0; page.tick(r); } if (o) { U.by = o.dataset.gb; page.tick(r); } if (e.target.closest("[data-gm]")) { U.many = !U.many; page.tick(r); } }; this.tick(r); },
    tick(r) { const e = $("#g1", r); if (!e) return; const g = z(), a = acct(chosen()), h = hero(g), k = h + innerWidth; if (r._g !== k) { r._g = k; e.innerHTML = h; if (a && a.run) PT.charts(e, { a, h: PH ? 170 : 230 }); } if (OBS) { put($("#g0", r), OB.duelBox()); OB.duelChart(r); }
      put($("#g6", r), LG.html(g)); put($("#g5", r), stocks()); put($("#g2", r), g ? holds(g) + second(g) + newest(g) : ""); put($("#g3", r), g ? now(g) : ""); put($("#g4", r), (g ? learned(g) : "") + exam()); }
  };

  // ---------- the sheet of one of them ----------
  const past = s => { const p = s.past || {}; return sec("Past test", fg([["Since 2017", c(p.y, pc(p.y)), "a year"], ["Deepest fall", dn(Math.abs(p.dd))], ["Since 2024", c(p.y24, pc(p.y24)), `S&P 500 ${pc(p.spy24)}`], ...(no(p.after) ? [] : [["After it was made", c(p.after, pc(p.after)), `S&P 500 ${pc(p.aspy)}`]])])); };
  const rule = id => { const s = S(id); return s ? why(id) + sec("The rule", `<dl class="wr">${s.words.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`) + (s.way ? sec("How it was made", `<p>${esc(L.cap(s.way))}, in the test of Engine 2.0.</p>`) : "") + past(s) : mt("Reading the sheet…"); };
  const inside = id => { const g = F.god, m = mix(id), M = (id === GOD || id === TWIN) && g ? parts(g, id === TWIN) : m ? m.members : null; return M ? sec("Its strategies", M.filter(q => q[1] > .005).map(([i, w]) => { const a = acct(i); return `<div class="gd-r" ${a ? at(i) : ""}><i class="k0"></i><b>${esc((S(i) || {}).name || i)}</b><span>${dn(100 * w)}</span><strong>${a && a.run ? c(a.tot, pc(a.tot, 2)) : "–"}</strong></div>`; }).join("")) + (m ? past(m) : "") + (!m && id !== GOD && id !== TWIN && !X(id) && S(id) ? why(id) : "") + (id === GOD && g.god.market ? sec("The market now", `<p>${esc(say(g.god.market))}</p>`) : "") : ""; };
  void kv; void ud;
  const goal = () => { const a = acct(GOD); return a && a.run ? { n: a.days, of: DAYS, over: a.days >= DAYS } : null; };
  return { goal, both: () => { const g = F.god; return g && g.god ? new Set([...parts(g), ...parts(g, 1)].map(m => m[0])) : new Set(); }, acct, WHO, parts, page, runs: id => !!(acct(id) || {}).run, X, S, mix, rule, inside };
})();
