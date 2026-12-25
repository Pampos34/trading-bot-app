// LAB: is the Lab well, and what a strategy still has to pass before the bot. Both are worked out on the PC (bot/research/health.py and road.py) and only shown here.
// Files: status.json "health" [[key, what is checked, 0 well 1 worth a look 2 broken, how it is]]; road.json { steps, rows: { D219: [[0 no 1 not yet 2 yes, figure], ...] } }.
const RD = (() => {
  const { esc, no, it, few, F, need } = L, { sec, mt } = PT;
  // ---------- is the Lab well ----------
  const list = () => (F.status || {}).health || [], sick = () => list().filter(q => q[2]).sort((a, b) => b[2] - a[2]), LAMP = ["ok", "warn", "off"], BELOW = ["live", "books", "opening", "prices"];      // well, they stand once: in the list "Is everything running?" on the same page
  const well = () => { const A = list(); if (!A.length) return ""; const S = sick(), row = q => `<div class="s-${LAMP[q[2]]}"><i></i><b>${esc(q[1])}</b><span>${esc(q[3])}</span></div>`;
    return sec("Is the Lab well?", `<p class="mt">${S.length ? `${few(S.length, "thing")} of ${it(A.length)} ${S.length === 1 ? "needs" : "need"} a look. ` : `All ${it(A.length)} checks are fine. `}The PC checks this every two minutes.</p><div class="ste">${[...S, ...A.filter(q => !q[2] && !BELOW.includes(q[0]))].map(row).join("")}</div>`); };
  // ---------- the road to the bot ----------
  const file = () => { need("road", 300); return F.road || null; }, of = id => { const f = file(); return f && f.rows[id] || null; };
  const done = id => { const r = of(id); return r ? [r.filter(q => q[0] === 2).length, r.length] : null; }, MARK = ["No", "Not yet", "Yes"];
  const say = id => { const r = of(id); if (!r) return ""; const n = done(id), out = r.filter(q => q[0] === 0).length; return `${it(n[0])} of ${it(n[1])} steps to your bot passed${out ? `, ${it(out)} not` : ""}`; };
  const road = id => { const f = file(), r = of(id); if (!r) return ""; return sec("The road to your bot", `<p class="mt">${say(id)}. Every strategy has to pass the same steps. This page only shows them: nothing goes to your bot without your own yes.</p><ol class="rway">${f.steps.map(([, n, why], i) => `<li class="w-${["no", "wait", "yes"][r[i][0]]}"><i>${MARK[r[i][0]]}</i><div><b>${esc(n)}</b>${why ? `<small>${esc(why)}</small>` : ""}</div><span>${esc(String(r[i][1]).replace(/-(?=\d)/g, "−"))}</span></li>`).join("")}</ol>`); };
  return { list, sick, well, of, done, say, road };
})();
