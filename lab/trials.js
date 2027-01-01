// The newest tests as one line (Research, Experiments): every test of the last 24 hours, the worst at the left and the best at the right. Green is ahead of the S&P 500, red is behind it. A golden dot is a discovery,
// a violet ring is promising. Everything comes from the finished tests on file (V.archive) and from status.json. It is a still drawing, made again only when a new test is finished, so it costs a phone nothing.
const TY = (() => {
  const { esc, no, pc, it, F, put } = L, $ = (q, r) => r.querySelector(q), PH = document.documentElement.classList.contains("ph"), FEW = 40;
  const END = { top: ["Discovery", "255,206,130"], find: ["Promising", "214,160,255"], yes: ["Better than before", "95,233,168"], maybe: ["Unclear", "190,184,214"], no: ["Rejected", "190,184,214"] };
  const recent = () => ((F.status || {}).last || []).filter(q => q && q.id && q.t), fate = (stage, result) => stage === 2 ? "top" : stage > 0 ? "find" : result === "supported" ? "yes" : result === "unclear" ? "maybe" : "no";

  // ---------- the tests: those that check a strategy again are no ideas of their own ----------
  let memo = "", list = [], daily = true;
  function tests() {
    const X = V.archive(), l = recent(), key = [X.length, X[0] && X[0][0], l[0] && l[0].id, Math.floor(Date.now() / 6e5)].join(); if (key === memo) return list; memo = key; const M = new Map();
    const spy = (((F.board || {}).spyfig || {}).y ?? (l.find(q => !no(q.spy)) || {}).spy ?? 14), add = (id, t, name, way, y, d, end, s) => { if (!/^(hard|weak)$/.test(way) && !no(y)) M.set(id, { id, t, name, y, d, end, spy: s ?? spy, l: Math.log((100 + Math.max(-80, y)) / (100 + (s ?? spy))) }); };
    for (const q of X) add(q[0], q[1], q[3], q[2], q[11][0], q[11][1], fate(q[8], q[4])); for (const q of l) add(q.id, q.t, q.title, q.way, q.y, q.d ?? (M.get(q.id) || {}).d, fate(q.stage, q.result), q.spy);
    const A = [...M.values()].sort((a, b) => b.t - a.t), day = A.filter(q => q.t > (OBS && F.status ? F.status.t : Date.now() / 1000) - 86400); daily = day.length >= FEW; return list = (daily ? day : A.slice(0, FEW)).sort((a, b) => a.l - b.l || a.id - b.id);
  }

  // ---------- the line ----------
  let root = null, hot = null, W = null;
  const f1 = v => v.toFixed(1), path = P => P.map((p, i) => { if (!i) return "M" + p.map(f1); const a = P[i - 2] || P[i - 1], b = P[i - 1], e = P[i + 1] || p, s = .16; return `C${[b[0] + (p[0] - a[0]) * s, b[1] + (p[1] - a[1]) * s, p[0] - (e[0] - b[0]) * s, p[1] - (e[1] - b[1]) * s, ...p].map(f1)}`; }).join("");
  function draw(box) {
    const A = tests(), w = box.clientWidth, h = box.clientHeight, s = [w, h, memo].join(); if (!w || !h || W && W.s === s && box.firstElementChild) return; const hi = Math.max(.12, ...A.map(q => q.l)), lo = Math.min(-.12, ...A.map(q => q.l)), k = Math.max(lo, -hi * 1.1), t = 26, b = 22, x = i => 6 + (w - 20) * (A.length > 1 ? i / (A.length - 1) : .5), y = l => t + (hi - Math.max(k, l)) / (hi - k) * (h - t - b), y0 = y(0); W = { s, A, x, y, w, h };
    if (A.length < 2) { box.innerHTML = ""; return; } const P = A.map((q, i) => [x(i), y(q.l)]), d = path(P), area = `${d}L${f1(x(A.length - 1))},${f1(y0)}L${f1(x(0))},${f1(y0)}Z`, o = y0 / h, e = P[P.length - 1];
    const side = (id, y, hh, col, dark) => `<clipPath id="tyc${id}"><rect x="-20" y="${f1(y)}" width="${w + 40}" height="${f1(Math.max(0, hh))}"/></clipPath><g clip-path="url(#tyc${id})"><path d="${area}" fill="url(#tyf${id})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="9" opacity=".13"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    const mark = A.map((q, i) => q.end === "top" ? `<circle cx="${f1(P[i][0])}" cy="${f1(P[i][1])}" r="9" fill="#ffce82" opacity=".25"/><circle cx="${f1(P[i][0])}" cy="${f1(P[i][1])}" r="4.2" fill="#ffdfa8"/>` : q.end === "find" ? `<circle cx="${f1(P[i][0])}" cy="${f1(P[i][1])}" r="3.8" fill="#0a0614" stroke="#d6a0ff" stroke-width="1.7"/>` : "").join("");
    box.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="tyfa" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f1(e[1])}" y2="${f1(y0)}"><stop stop-color="#5fe9a8" stop-opacity=".42"/><stop offset="1" stop-color="#5fe9a8" stop-opacity=".02"/></linearGradient><linearGradient id="tyfb" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f1(y0)}" y2="${f1(Math.max(P[0][1], y0 + 1))}"><stop stop-color="#ff6f7d" stop-opacity=".02"/><stop offset="1" stop-color="#ff6f7d" stop-opacity=".38"/></linearGradient></defs>
      ${side("a", -20, y0 + 20, "#5fe9a8")}${side("b", y0, h - y0 + 20, "#ff6f7d")}<path d="M0,${f1(y0)}H${w}" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><text x="${o > .5 ? 2 : w - 2}" y="${f1(o > .5 ? y0 - 9 : y0 + 19)}" text-anchor="${o > .5 ? "start" : "end"}">S&amp;P 500</text>${mark}<circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="11" fill="#5fe9a8" opacity=".22"/><circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="4.5" fill="#fff"/></svg><i class="tyh" hidden></i>`; at();
  }
  function at() { const e = $(".tyh", root), j = hot ? W.A.findIndex(q => q.id === hot.id) : -1; if (!e) return; e.hidden = j < 0; if (j >= 0) e.style.transform = `translate(${f1(W.x(j))}px, ${f1(W.y(W.A[j].l))}px)`; }

  // ---------- the words around it ----------
  function words() {
    const A = list, up = A.filter(q => q.l > 0).length, q = hot || A[A.length - 1], one = (v, t, k = "") => `<div><strong class="${k}">${v}</strong><span>${t}</span></div>`;
    put($(".tyn", root), A.length ? one(it(A.length), daily ? "ideas in 24 hours" : "newest ideas") + one(it(up), "beat the S&amp;P 500", "up") + one(it(A.length - up), "stayed behind it", "dn") : `<p class="mt">The line begins with the first finished tests.</p>`);
    put($(".tyw", root), q ? `<button data-go="exp:${q.id}"><span><small>${hot ? `Tested on ${L.dm(q.t)}` : "The best of them"}</small><b>${esc(L.brief(q.name))}</b><small><em style="color:rgb(${END[q.end][1]})">${END[q.end][0]}</em>${no(q.d) ? "" : `, deepest fall ${Math.abs(Math.round(q.d))}%`}</small></span><strong class="${q.l > 0 ? "up" : "dn"}">${pc(q.y, 0)}<small>a year</small></strong></button>` : "");
  }
  const HTML = `<section class="gwy ty"><div class="tyn"></div><div class="tyl" role="img" aria-label="The newest tests, from the worst to the best"></div><div class="tyk"><span>Worst</span><span><i class="g2"></i>Discovery</span><span><i class="g1"></i>Promising</span><span>Best</span></div><div class="tyw"></div></section>`;
  function open(r) {
    root = r; hot = null; W = null; const box = $(".tyl", r); let down = null;
    const near = e => { if (!W || W.A.length < 2) return null; const b = box.getBoundingClientRect(), n = W.A.length - 1, i = Math.round((e.clientX - b.left - W.x(0)) / (W.x(n) - W.x(0)) * n); return W.A[Math.max(0, Math.min(n, i))]; }, set = q => { if ((q && q.id) === (hot && hot.id)) return; hot = q; at(); words(); };
    box.onpointerdown = e => { down = e.clientX; if (e.pointerType !== "touch") set(near(e)); }; box.onpointermove = e => { if (e.pointerType !== "touch" || down !== null) set(near(e)); }; box.onpointerup = e => { down = null; set(near(e)); }; box.onpointercancel = () => { down = null; }; box.onpointerleave = e => { down = null; if (e.pointerType !== "touch") set(null); }; box.onclick = () => { if (hot && !PH) MP.go("exp:" + hot.id); };
  }
  function tick(r) { if (root !== r) open(r); draw($(".tyl", r)); if (hot && !list.some(q => q.id === hot.id)) { hot = null; at(); } words(); }
  return { HTML, tick, recent, tests, test: { get hot() { return hot; }, get W() { return W; } } };
})();
