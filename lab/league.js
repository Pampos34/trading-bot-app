// LAB: the God Portfolio's new way, shown beside today's on the page of the God Portfolio (god.js). Every way of choosing is a team, money moves between teams only
// on proof, and every change is marked right or wrong later. The PC decides everything (bot/research/god3.py); this file only shows it.
// Files: the part "league" of god.json; the play accounts G005 (the new way) and G006 (the new way as it started, never changed) in shadow.json.
const LG = (() => {
  const { esc, no, pc, nf, dn, it, c, few, dm } = L, { mt, sec } = PT, NEW = "G005", KEPT = "G006", OLD = "G002", ENOUGH = 63, U = { open: "" }, K = { picks: 0, base: 1, fund: 2 };
  const name = (z, i) => ((z.info || {})[i] || {}).name || (GD.S(i) || {}).name || i, team = (z, i) => (z.teams.find(t => t.id === i) || {}).name || i;
  const TITLE = "The new way, beside today's", RULE = "Each way of choosing strategies is a team. Money moves to a team only after it is clearly ahead for at least half a year, a small step at a time.";
  // the two ways over the same days
  function same(z) {
    const a = GD.acct(NEW); if (!a || !a.run) return `<p class="mt">It buys for the first time when the market opens next, with play money at live prices.</p>`;
    const o = GD.acct(OLD), k = GD.acct(KEPT), sp = L.spySince(a.since), R = [["The new way", a.tot], ["Today's way", o && o.run ? MD.since(o, a.since) : null], ["The new way, never changed", k && k.run ? MD.since(k, a.since) : null], ["S&P 500", sp && sp.tot]].filter(q => !no(q[1]));
    return `<div class="gd-w"><span>Since ${dm(a.since)}, play money</span>${R.map(([n, v]) => `<div><span>${n}</span><b>${c(v, pc(v, 2))}</b></div>`).join("")}</div>`;
  }
  function teams(z) {
    const T = [...z.teams].sort((a, b) => b.share - a.share || (K[a.kind] ?? 0) - (K[b.kind] ?? 0));
    const row = t => { const n = t.members.length, f = t.fund, on = U.open === t.id, sum = t.members.reduce((s, m) => s + m[1], 0) || 1, far = f && f.n >= ENOUGH;
      return `<div class="gd-r lg-r" ${n ? `data-lt="${esc(t.id)}" role="button" aria-expanded="${on}"` : ""}><i class="k${K[t.kind] ?? 0}"></i><b>${esc(t.name)}<small>${t.kind === "fund" ? "Gets money only if it wins" : n ? `${it(n)} ${n === 1 ? "strategy" : "strategies"}` : "No member yet"}</small></b><span>${dn(100 * t.share)}</span><strong>${t.days ? c(t.live, pc(t.live, 1)) : "–"}</strong><strong>${t.kind === "fund" ? "" : far ? c(f.y, pc(f.y, 0)) : "–"}</strong></div>`
        + (on && n ? `<div class="gd-in">${t.members.map(([i, w]) => `<div class="gd-r lg-r" ${GD.acct(i) ? `data-go="acc:${esc(i)}"` : ""}><i></i><b>${esc(name(z, i))}</b><span>${nf(100 * t.share * w / sum, 1)}%</span><strong></strong><strong></strong></div>`).join("")}</div>` : ""); };
    const most = Math.max(0, ...T.map(t => t.days || 0));
    return sec("Its teams", `<div class="gd-b" aria-hidden="true">${T.filter(t => t.share > .005).map(t => `<i class="k${K[t.kind] ?? 0}" style="flex:${t.share}"></i>`).join("")}</div><div class="gd-r lg-r hd"><i></i><span>Team</span><span>Money</span><span>Live</span><span data-tip="Its lead over the S&P 500 fund a year, on the live days of both. Shown after ${ENOUGH} trading days, because fewer days say nothing">Lead</span></div>${T.map(row).join("")}<p class="mt">${RULE} Lead is what a team earned more than the S&P 500 fund, as a yearly figure${most < ENOUGH ? `. It appears after ${ENOUGH} live trading days${most ? `, now ${it(most)}` : ""}` : ""}.</p>`);
  }
  function moves(z) {
    const P = [...(z.proofs || [])].reverse(), m = z.marks || {}, done = (m.right || 0) + (m.wrong || 0), X = [...(z.left || [])].reverse().slice(0, 4);
    return sec("Money that moved", P.length ? P.slice(0, 4).map(q => `<div class="gd-l"><b>To ${esc(team(z, q.to))}</b><time>${dm(q.day)}</time><p>From ${esc(team(z, q.from))}. Over ${it(q.n)} live days it was ahead by ${nf(q.y, 0)}% a year, ${nf(q.sd ? q.y / q.sd : 0, 1)} times the uncertainty of that figure.</p></div>`).join("") : mt("None yet. A team has to be clearly ahead over at least 126 live trading days first."))
      + sec("Was each change right?", done || m.open ? `<div class="gd-w"><div><span>Right</span><b class="${m.right ? "up" : ""}">${it(m.right || 0)}</b></div><div><span>Wrong</span><b class="${m.wrong ? "dn" : ""}">${it(m.wrong || 0)}</b></div><div><span>Still waiting</span><b>${it(m.open || 0)}</b></div></div><p class="mt">Each time a strategy replaces another, both are followed for ${ENOUGH} more trading days. Right means the new one did better.</p>` : mt(`No change yet. Each time a strategy replaces another, both are followed for ${ENOUGH} more trading days, and the change is marked right or wrong.`))
      + (X.length ? sec("Left lately", X.map(q => `<div class="gd-l"><b>${esc(name(z, q.id))}</b><time>${dm(q.day)}</time><p>${esc(q.why || team(z, q.team))}</p></div>`).join("")) : "");
  }
  function html(g) {
    const z = g && g.league; if (!g) return "";
    if (!z || !(z.teams || []).length) return `<div class="gd-nw">${sec(TITLE, `<p>A second God Portfolio with new rules is ready and waits. It makes its first choice when the repeated tests on the complete price table are done, so that nothing in it rests on the old prices.</p><p class="mt">${RULE} Today's God Portfolio stays exactly as it is, and both run side by side with play money.</p>`)}</div>`;
    return `<div class="gd-nw">${sec(TITLE, `<p class="mt">The same engine, with new rules for the money. Today's God Portfolio stays exactly as it is.</p>${same(z)}`)}${teams(z)}${moves(z)}</div>`;
  }
  const click = e => { const t = e.target.closest("[data-lt]"); if (!t) return 0; U.open = U.open === t.dataset.lt ? "" : t.dataset.lt; return 1; };
  return { html, click, NEW, KEPT };
})();
