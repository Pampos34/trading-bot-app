// LAB: the strategy controller (Strategies, Controller). Every evening it decides by itself which strategies run and with what share of the money, on play money only.
// controller.json: what it decided and why, its play account beside its opponents, what it saw. This page only shows: nothing here can change a decision.
const CO = (() => {
  const { esc, no, pc, nf, us, it, c, few, dm, F, need, put } = L, { mt, sec } = PT, PH = document.documentElement.classList.contains("ph"), $ = (q, r) => r.querySelector(q);
  const KIND = { first: "First list", lean: "Market", halve: "Half share", whole: "Whole share", replace: "Exchange", back: "Old list", promise: "New measurement", keep: "No change" }, SIDE = { momentum: "momentum", dip: "dip buyer" };
  let all = 0; const last = A => A && A.length ? A[A.length - 1] : null, share = v => nf(100 * v, 1) + "%", tot = v => no(v) ? null : v / 10 - 100;

  // ---------- tonight's decision and the play account ----------
  function head(z) {
    const t = z.tonight || {}, m = z.money || {}, v = last(m.controller), p = tot(v), n = (z.days || []).length, off = t.missed ? "The test PC did not work that evening, so the last list stayed." : t.verdict === "no" ? `No decision. The last list stays: ${(t.against || []).join("; ")}.` : (t.why || []).join(" ");
    return `<div class="hl"><h1>${z.running && n ? `${us(v)} <span>${c(p, pc(p, 2))}</span>` : `It starts on ${dm(z.start)}`}</h1><p>The controller chooses the strategies and their shares by itself, every evening. Play money only: your bot and your real account are not touched.</p></div>`
      + `<div class="co1"><span>${t.rehearsal ? "Rehearsal" : "Decision"} of ${dm(z.day)}${z.next ? `, for ${dm(z.next)}` : ""}</span><p>${esc(off)}</p>${(t.watch || []).map(w => `<small>${esc(w)}</small>`).join("")}</div>`;
  }
  function rivals(z) {
    const m = z.money || {}, n = (z.days || []).length; if (!n) return sec("Against the others", mt("From the first day on it is compared with the same strategies without any change, simple momentum, the God Portfolio and the S&P 500."));
    const r = z.random, R = [["Controller", last(m.controller), 1], ["The same six, never changed", last(m.same)], ["S&P 500", last(m.spy)], ["Simple momentum", last(m.simple)], ["God Portfolio", last(m.god)]].filter(q => !no(q[1])).sort((a, b) => b[1] - a[1]);
    return sec("Against the others", `<div class="cor">${R.map(([k, v, me]) => `<div class="${me ? "me" : ""}"><span>${k}</span><b>${us(v)}</b><b>${c(tot(v), pc(tot(v), 2))}</b></div>`).join("")}</div>`
      + mt(`${few(n, "trading day")}, each began with $1,000. ${r ? `The same changes on random days would have ended between ${us(last(r[0]))} and ${us(last(r[2]))} in 8 of 10 cases${no(z.beats) ? "" : `; the controller beat ${it(100 * z.beats)}% of them`}.` : "As soon as it changes something, the same changes on random days are shown here too."}${n < 63 ? " So few days are mostly luck." : ""}`)
      + (z.old && z.old.days ? mt(`The newest list is ${nf(Math.abs(100 * z.old.ahead), 1)}% ${z.old.ahead >= 0 ? "ahead of" : "behind"} the list before it after ${few(z.old.days, "trading day")}. At 15% behind, the old list comes back.`) : ""));
  }

  // ---------- the list in force ----------
  function list(z) {
    const l = z.list || {}, A = l.rows || [], M = Math.max(.01, ...A.map(q => q.share)), N = z.need || {}; if (!A.length) return "";
    const how = q => { const v = q.live; return !v || !v.n ? "no live day yet" : no(v.z) ? few(v.n, "live day") : `${few(v.n, "live day")}, ${v.n < (N.halve || 20) ? "too early to judge" : v.z < -1.5 ? "behind its promise" : "within its promise"}`; };
    return sec(z.running ? `Its strategies since ${dm(l.from)}` : "Its first list", `<div class="col0">${A.map(q => `<div data-go="acc:${esc(q.id)}"><div><b>${esc(L.brief(q.name))}</b><small>${[SIDE[q.side], q.half ? "half share" : "", how(q)].filter(Boolean).join(", ")}</small></div><u><i class="${q.side === "momentum" ? "m" : ""}" style="width:${(100 * q.share / M).toFixed(1)}%"></i></u><strong>${share(q.share)}</strong></div>`).join("")}</div>` + mt(`A strategy that falls clearly behind its promise gets half its share, from ${it(N.halve || 20)} live days on. After ${it(N.leave || 63)} it can be exchanged, but only for one with a complete proof.`));
  }

  // ---------- what it sees ----------
  function market(z) {
    const m = z.market || {}, W = z.world || [], s = z.size || {}; if (no(m.state) && !W.length) return "";
    const word = no(m.state) ? "Not known" : m.state ? "Calm rise" : "Under stress";
    return sec("The market it sees", `<div class="cow"><strong>${word}</strong><p>${no(m.state) ? "The shares stay equal." : `Since ${dm(m.since)}. ${m.state ? "The shares lean toward momentum." : "The shares lean toward the dip buyers."}${m.other ? ` The S&P 500 has been on the other side of its average for ${few(m.other, "evening")}; after ${it(m.of)} in a row this changes.` : ""}`}</p></div>`
      + `<div class="cox">${W.map(q => `<div><span>${esc(q.name)}</span><b>${no(q.v) ? "–" : `${nf(q.v, 1)}${/^%/.test(q.unit) ? q.unit : " " + q.unit}`}</b><small>${q.vote ? "decides" : "only watched"}</small></div>`).join("")}</div>`
      + mt(s.value ? `Size step of your real account: ${us(s.step, 0)}. Which strategies fit each amount is still being measured.` : "The size step appears when the value of your real account has arrived."));
  }
  const next = z => { const R = z.refused || {}, C = z.candidates || [], K = Object.entries(R); return sec("Who could come in", C.length ? mt(`${few(C.length, "strategy").replace("strategys", "strategies")} with a complete proof: ${C.map(q => esc(L.brief(L.name(q)))).join(", ")}.`) : mt(R.proof ? esc(R.proof) : K.length ? `Nobody yet. Not passed: ${K.map(([k, n]) => `${esc(k)} ${it(n)}`).join(", ")}.` : "Nobody at the moment.")); };

  // ---------- the diary and the record ----------
  function diary(z) {
    const A = [...(z.log || [])].reverse(), B = A.slice(0, all ? 60 : PH ? 5 : 8), r = z.record || {};
    return sec("Every evening", B.map(q => `<div class="gd-l"><b>${q.missed ? "PC was off" : q.verdict === "no" ? "Refused by the checker" : q.rehearsal ? "Rehearsal" : KIND[q.kind] || "Decision"}</b><time>${dm(q.day)}</time><p>${esc((q.why || []).join(" "))}</p></div>`).join("") + (A.length > B.length || all ? `<button class="mr" data-cal>${all ? "Fewer" : `All ${it(A.length)}`}</button>` : "")
      + `<p class="mt">${r.ok ? `${few(r.lines, "evening")} written once and never changed. ${r.stamped ? `${it(r.stamped)} sealed with a public time stamp.` : "The first public time stamp is on its way."}` : `<b class="dn">The record does not fit any more. Nothing here counts until this is cleared up.</b>`}</p>`);
  }

  function tick(r) {
    need("controller", 600); const z = F.controller, e = $(".co", r); if (!e) return;
    if (!z) { r._k = ""; return put(e, `<div class="hl"><h1>Strategy controller</h1><p>Its first evening has not arrived yet. It will choose the strategies and their shares by itself, on play money only.</p></div>`); }
    const k = z.t + "|" + all + "|" + innerWidth; if (r._k === k) return; r._k = k; const m = z.money || {}, D = z.days || [];
    e.innerHTML = `<div class="co0">${head(z)}</div>${D.length ? `<div class="coc"></div>` : ""}<div class="co2"><div>${rivals(z)}${list(z)}</div><div>${market(z)}${next(z)}${diary(z)}</div></div>`;
    const g = $(".coc", e); if (g) L.lines(g, [{ n: "Controller", v: [1000, ...m.controller], col: "var(--up)", w: 2 }, { n: "The same six, never changed", v: [1000, ...m.same], col: "var(--past)" }, { n: "S&P 500", v: [1000, ...m.spy], col: "var(--low)" }], ["", ...D], { h: PH ? 190 : 260, base: 1000, f: v => us(v, 0), xl: d => d ? dm(d) : "Start" });
  }
  function draw(r) { r.innerHTML = `<div class="gr co"></div>`; r._k = ""; r.onclick = e => { if (e.target.closest("[data-cal]")) { all = !all; tick(r); } }; tick(r); }
  return { page: { draw, tick } };
})();
