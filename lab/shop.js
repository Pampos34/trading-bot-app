// LAB: the daily winners, for both layouts. The three best of a day come from the live accounts; everything they become comes from past tests.
const WS = (() => {
  const { esc, no, pc, it, c, few, dm, age, F, model, put } = L, { mt, fg, pts, WAY } = PT, PH = document.documentElement.classList.contains("ph"), $ = (q, r) => r.querySelector(q);
  const S = () => F.status || {}, box = () => S().shop || (F.board || {}).shop || { rows: [] }, toX = id => PH ? `data-x="${id}"` : `data-go="exp:${id}"`, toD = id => PH ? `data-open="D${id}"` : `data-go="disc:D${id}"`, toA = id => PH ? `data-open="${id}"` : `data-go="acc:${id}"`;
  const day = d => dm(Date.parse(d + "T12:00Z") / 1000), short = s => String(s || "").split(" · ")[0], LV = { 2: ["g2", "Strong discovery"], 1: ["g1", "Discovery"], 0: ["t1", "Promising"], "-1": ["n1", "Not better"] };
  const tag = (k, t) => `<span class="rs ${k}"><i></i>${t}</span>`, runs = id => (S().running || []).find(r => r.id === id);

  // ---------- who leads: every account of a strategy or a find, by its profit of the day ----------
  function leaders() {
    const m = model(), A = [...m.S.filter(x => x.a).map(x => ({ id: x.id, n: x.name, a: x.a })), ...[...PT.finds(), ...PT.trials()].map(q => ({ id: "D" + q.id, n: q.name, a: m.A["D" + q.id] }))].filter(q => q.a && q.a.since && !no(q.a.day) && q.a.day > 0).sort((a, b) => b.a.day - a.a.day), out = [], seen = new Set();
    for (const q of A) { if (seen.has(q.id) || out.some(o => Math.abs(o.a.day - q.a.day) < .002)) continue; seen.add(q.id); out.push(q); if (out.length === 3) break; } return out;
  }
  const podium = () => { const A = leaders(); return A.length ? A.map((q, i) => `<div class="wp" ${toA(q.id)}><i>${i + 1}</i><div><b>${esc(q.n)}</b><span>${q.id}${q.a.pos ? `, ${few(q.a.pos.length, "stock")}` : ""}</span></div><strong>${c(q.a.day, pc(q.a.day, 2))}</strong></div>`).join("") : mt("The first live day is still being counted. The three best accounts stand here as soon as there are profits."); };

  const dayer = () => { L.need("day/rules", 1800); const m = DT.model(), A = m ? [...m.A].filter(a => a.day > .0005).sort((a, b) => b.day - a.day).filter((a, i, B) => !i || Math.abs(a.day - B[i - 1].day) > .002).slice(0, 3) : [];
    return A.length ? `<div class="wh2"><h2>${m.on ? "Day trading, leading now" : "Best day traders of the last day"}</h2></div><div class="wps">${A.map((a, i) => `<div class="wp" ${PH ? `data-day="${a.id}"` : `data-go="day:${a.id}"`}><i>${i + 1}</i><div><b>${esc(DT.name(a.id))}</b><span>${a.id}, ${few(a.n, "trade")} so far</span></div><strong>${c(a.day, pc(a.day, 2))}</strong></div>`).join("")}</div>` : ""; };

  // ---------- the tests of one winner ----------
  const test = e => { const r = e.st === "running" && runs(e.id), l = e.lv !== null && LV[e.lv], w = WAY(e.way);
    return `<div class="wt ${e.st}" ${e.st === "done" ? toX(e.id) : ""}><div><b>${esc(w)}</b>${l ? tag(l[0], l[1]) : e.st === "running" ? `<em class="on">Testing now</em>` : e.st === "queued" ? `<em>Waiting</em>` : `<em>Not finished</em>`}</div>${r ? `<i class="pb"><u data-pr="${e.id}" style="width:${(100 * RS.part(r)).toFixed(1)}%"></u></i><p data-lf="${e.id}">${RS.left(r)}</p>` : e.st === "done" && !no(e.y) ? `<p>${no(e.py) ? "" : `${pc(e.py, 0)} a year before, `}${pc(e.y, 0)} now${no(e.lead) ? "" : `, ${pts(e.lead, "spy")} to the S&P 500`}</p>` : ""}</div>`; };
  const out = p => p.best ? `<div class="wb" ${toD(p.best.id)}>${tag(...LV[p.best.lv])}<b>${esc(L.brief(p.best.title))}</b><span>${no(p.best.lead) ? "" : `${pts(p.best.lead, "spy")} a year more than the S&P 500`}</span></div>` : `<p class="wno">${p.left ? "Nothing better yet." : "No better version was found."}</p>`;
  const lane = p => { const d = p.n - p.left; return `<section class="wl"><header><div><h3>${p.place ? `${p.place}. ` : ""}${esc(p.name)}</h3></div>${no(p.got) ? "" : `<strong>${c(p.got, pc(p.got, 2))}</strong>`}</header><div class="ws"><i class="pb"><u style="width:${p.n ? 100 * d / p.n : 0}%"></u></i><span>${it(d)} of ${it(p.n)} tested</span></div>${out(p)}${(p.exps || []).map(test).join("")}</section>`; };
  const none = () => mt("The first winners are chosen tonight, after the closing prices arrive. Then each of the three is twisted in 8 ways, crossed with the others, and tested on the whole past.");
  const olds = A => A.length ? `<section class="wo"><header><h3>Earlier days</h3></header>${A.map(w => `<div class="wd0"><time>${day(w.day)}</time><div>${w.picks.filter(p => p.place).map(p => `<p><b>${esc(p.name)}</b> ${c(p.got, pc(p.got, 2))}<span>${p.best ? `${LV[p.best.lv][1]}: ${esc(short(p.best.title))}` : p.left ? `${it(p.n - p.left)} of ${it(p.n)} tested` : "no better version"}</span></p>`).join("")}</div></div>`).join("")}</section>` : "";
  const win = { draw(r) { r.innerHTML = `<div class="wx"><div class="hl" id="wh"></div><div class="wps" id="wp"></div><div id="wd"></div><div id="wq"></div><div class="wls" id="wl"></div><div id="wt"></div><div id="wo"></div></div>`; },
    tick(r) { const A = S().winners || [], w = A[0], o = L.open(), P = (id, h) => put($(id, r), h), left = w ? w.picks.reduce((a, p) => a + p.left, 0) : 0;
      P("#wh", `<h1>${o ? "Leading today" : "Best of the last trading day"}</h1><p>${o ? "Live. The three that lead when the market closes are taken into the Lab tonight." : "Every evening the three most profitable accounts are twisted and tested."} One good day can be luck, so only the past tests decide who qualifies.</p>`);
      P("#wp", podium()); P("#wd", dayer()); P("#wq", w ? `<div class="wh2"><h2>Winners of ${day(w.day)}</h2><span>${left ? `${few(left, "test")} still to do` : "all tests are done"}</span></div>` : `<div class="wh2"><h2>What the Lab makes of them</h2></div>${none()}`); P("#wl", w ? w.picks.filter(p => !p.seg && (p.n || p.place)).map(lane).join("") : ""); const dt = w ? w.picks.filter(p => p.seg === "day") : []; P("#wt", dt.length ? `<div class="wh2"><h2>Best day traders of ${day(w.day)}</h2><span>played on every minute since 2017</span></div><div class="wls">${dt.map(lane).join("")}</div>` : ""); P("#wo", olds(A.slice(1))); RS.prog(r); } };

  return { win };
})();
