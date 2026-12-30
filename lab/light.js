// The northern lights (Research, Experiments): every ray is one of the newest finished tests, the newest at the right. How high it reaches = how far its profit a year is ahead of the S&P 500 (in even steps of
// growth); a test behind the S&P 500 hangs below the line. Everything comes from the finished tests on file (V.archive) and from status.json. Drawn on a plain canvas out of a few small pictures, so it needs no graphics chip.
const NL = (() => {
  const { esc, no, pc, it, F, put } = L, $ = (q, r) => r.querySelector(q), PH = document.documentElement.classList.contains("ph"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, cut = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = 2 * Math.PI, SEEN = "lab_light_seen";
  const END = { top: ["Discovery", "255,206,130"], find: ["Promising", "226,150,255"], yes: ["Better", "110,240,190"], maybe: ["Unclear", "140,160,255"], no: ["Rejected", "150,150,220"] };
  const recent = () => ((F.status || {}).last || []).filter(q => q && q.id && q.t), fate = (stage, result) => stage === 2 ? "top" : stage > 0 ? "find" : result === "supported" ? "yes" : result === "unclear" ? "maybe" : "no";

  // ---------- the tests ----------
  let memo = "", list = [];
  function tests(n) {      // the hard tests check a strategy again and are no ideas of their own
    const X = V.archive(), l = recent(), key = [n, X.length, X[0] && X[0][0], l[0] && l[0].id, (F.status || {}).t].join(); if (key === memo) return list; memo = key; const M = new Map();
    const spy = (((F.board || {}).spyfig || {}).y ?? (l.find(q => !no(q.spy)) || {}).spy ?? 14), add = (id, t, name, way, y, d, end, s) => { if (!/^(hard|weak)$/.test(way) && !no(y)) M.set(id, { id, t, name, y, d, end, l: Math.log((100 + Math.max(-80, y)) / (100 + (s ?? spy))) }); };
    for (const q of X) add(q[0], q[1], q[3], q[2], q[11][0], q[11][1], fate(q[8], q[4])); for (const q of l) add(q.id, q.t, q.title, q.way, q.y, q.d ?? (M.get(q.id) || {}).d, fate(q.stage, q.result), q.spy);
    return list = [...M.values()].sort((a, b) => a.t - b.t).slice(-n);
  }

  // ---------- the small pictures the light is made of ----------
  const pic = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; };
  const beam = (stops, w = 24, soft = 2) => pic(w, 256, (g, w, h) => { const q = g.createLinearGradient(0, h, 0, 0); stops.forEach(([p, c, a]) => q.addColorStop(p, `rgba(${c},${a})`)); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "destination-in"; const m = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 12; i++) { const x = (i / 6 - 1) * soft; m.addColorStop(i / 12, `rgba(0,0,0,${i % 12 ? Math.exp(-x * x) : 0})`); } g.fillStyle = m; g.fillRect(0, 0, w, h); });
  const ray = (a, b, c, k) => beam([[0, a, 0], [.03, a, k], [.3, a, .6 * k], [.62, b, .34 * k], [1, c, 0]]), spot = rgb => pic(64, 64, (g, w) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.13, `rgba(${rgb},.85)`); q.addColorStop(.42, `rgba(${rgb},.2)`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  let P = null; const pics = () => P ||= {
    veil: beam([[0, "64,226,170", 0], [.03, "64,226,170", .9], [.3, "60,190,200", .55], [.6, "90,120,250", .32], [1, "165,90,250", 0]], 24, 1.7), far: beam([[0, "90,110,255", 0], [.14, "80,140,240", .6], [.6, "120,90,245", .28], [1, "150,80,240", 0]], 24, 1.7), sea: beam([[0, "90,90,240", 0], [1, "64,226,170", .5]], 24, 1.7), low: beam([[0, "200,70,130", 0], [1, "255,120,140", .8]], 12),
    top: ray("255,220,150", "255,190,130", "255,160,170", 1), find: ray("226,150,255", "190,130,255", "150,110,255", .9), yes: ray("120,255,200", "110,190,255", "190,130,255", .85), maybe: ray("110,190,240", "110,130,240", "160,110,250", .5), no: ray("90,190,210", "110,130,240", "160,110,250", .36), gold: spot("255,206,130"), rose: spot("226,150,255"), mint: spot("170,255,220"), ice: spot("140,220,255") };

  // ---------- one picture ----------
  let root = null, raf = 0, last = 0, hot = null, T0 = 0, born = {}, W = null;
  const seen = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.bottom > 0 && b.top < innerHeight; };
  function fit(cv) { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !h) return null; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); return { g, w, h }; }
  function world(w, h) {
    const n = cut(Math.round(w / 8), 44, 200), A = tests(n), s = [w, h, memo].join(); if (W && W.s === s) return W; const top = Math.max(.2, ...A.map(q => q.l)), k = u => A.length ? u : 0, m = PH ? 6 : 20;
    const line = (u, t) => { const f = u * TAU; return h * (PH ? .73 : .75) + Math.sin(f * 1.05 + .5 + t * .11) * h * .06 + Math.sin(f * 2.4 + 2.1 - t * .17) * h * .028; }, x = u => m + (w - 2 * m - (PH ? 6 : 14)) * u, N = Math.round(w / (PH ? 4 : 5)), G = [];
    for (let i = 0; i <= N; i++) { const u = i / N; let a = 0, b = 0; A.forEach((q, j) => { const d = ((j + .5) / A.length - u) / .018; if (Math.abs(d) < 3) { const e = Math.exp(-d * d); a += Math.max(0, q.l) * e; b += e; } }); G.push(k(b ? Math.pow(a / b / top, .45) : 0)); }
    return W = { s, A, top, line, x, N, G, w, h, at: j => (j + .5) / A.length, tall: q => h * (.10 + .55 * Math.pow(q.l / top, .6)) };
  }
  function paint(cv) {
    const z = fit(cv); if (!z) return; const { g, w, h } = z, S = world(w, h), p = pics(), t = calm ? 0 : performance.now() / 1000 - T0, { A, N, G } = S, open = calm ? 1 : cut(t / 2.2), run = (F.status || {}).running || [], now = Date.now() / 1000; g.globalCompositeOperation = "lighter";
    const img = (q, x, y, W, H, a) => { if (a < .004 || H < 1) return; g.globalAlpha = Math.min(1, a); g.drawImage(q, x - W / 2, y - H, W, H); }, step = w / N;
    // a curtain far behind, the curtain itself and its light on the water. Slow waves run through the folds
    for (let i = 0; i <= N; i += 2) { const u = i / N, k = .5 + .3 * Math.sin(u * 17 - t * .32) + .2 * Math.sin(u * 43 + t * .5); img(p.far, S.x(u), S.line(.35 + u * .5, t * .7) - h * .13, step * 7, h * (.32 + .16 * k), (.10 + .16 * k) * open); }
    for (let i = 0; i <= N; i++) { const u = i / N, v = G[i], x = S.x(u), y = S.line(u, t), k = .62 + .2 * Math.sin(u * 31 - t * .9) + .18 * Math.sin(u * 83 + t * 1.3 + 2 * Math.sin(u * 13 - t * .4)); img(p.veil, x, y + 3, step * 4.6, h * (.2 + .42 * v) * (.86 + .14 * k), (.10 + .30 * v) * k * open); g.globalAlpha = cut((.10 + .2 * v) * k * open); g.drawImage(p.sea, x - step * 2.3, y, step * 4.6, h * .2); }
    // one ray for each test
    A.forEach((q, j) => { const u = S.at(j), x = S.x(u), y = S.line(u, t), age = born[q.id] ? t - born[q.id] : 9, grow = cut(open * 1.6 - (1 - u) * .6) * (age < 1.6 ? 1 - (1 - cut(age / 1.6)) ** 3 : 1), tw = calm ? 1 : .84 + .16 * Math.sin(t * (.7 + q.id % 7 * .13) + q.id * 1.7), on = hot && hot.id === q.id;
      if (q.l <= 0) { const H = h * .17 * cut(-q.l * 1.1, .08) * grow; g.globalAlpha = on ? 1 : .7 * tw; g.drawImage(p.low, x - 2.5, y, 5, H); return; } const H = S.tall(q) * grow, top = q.end === "top", f = top || q.end === "find", b = top ? 11 : f ? 6 : q.end === "yes" ? 5.5 : 4; img(p[q.end], x, y + 2, on ? b * 2 : b, H, (on ? 1.4 : 1) * tw);
      if (f || q.end === "yes") { const r = (top ? PH ? 26 : 36 : f ? PH ? 9 : 12 : 8) * (on ? 1.4 : 1) * (.92 + .08 * tw) * (1 + 1.6 * Math.max(0, 1 - Math.abs(age - 1.5))); g.globalAlpha = tw * grow; g.drawImage(p[top ? "gold" : f ? "rose" : "mint"], x - r, y - H * .95 - r, 2 * r, 2 * r); if (top) { const l = r * 1.25, y0 = y - H * .95; g.fillStyle = "rgb(255,232,190)"; for (const [a, b] of [[l, .9], [.9, l]]) { g.beginPath(); g.moveTo(x - a, y0); g.quadraticCurveTo(x, y0, x, y0 - b); g.quadraticCurveTo(x, y0, x + a, y0); g.quadraticCurveTo(x, y0, x, y0 + b); g.quadraticCurveTo(x, y0, x - a, y0); g.fill(); } } } });
    // the S&P 500, and at its end the test that runs now: its ray grows with what is done
    const e = S.x(1), q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, "rgba(255,255,255,.12)"); q.addColorStop(1, "rgba(255,255,255,.95)"); g.globalAlpha = open; g.strokeStyle = q; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= 90; i++) g.lineTo(S.x(i / 90), S.line(i / 90, t)); g.stroke();
    const y1 = S.line(1, t), busy = run[0], done = busy && busy.total > 1 ? busy.done / busy.total : 0; if (busy && !RS.off()) img(p.yes, e, y1 + 2, 8, h * (.08 + .3 * done) * (.95 + .05 * Math.sin(t * 5)), .9); const r = (PH ? 26 : 34) * (1 + (calm ? 0 : .12 * Math.sin(t * 2.1))); g.globalAlpha = open; g.drawImage(p.ice, e - r, y1 - r, 2 * r, 2 * r); if (!calm) { const k = (t * .4) % 1; g.globalAlpha = .55 * (1 - k); g.strokeStyle = "rgb(140,220,255)"; g.lineWidth = 1.2; g.beginPath(); g.arc(e, y1, 5 + 22 * k, 0, 7); g.stroke(); }
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.font = "500 12.5px Commissioner, sans-serif"; g.fillStyle = "#fff"; g.textAlign = "left"; g.shadowColor = "#070412"; g.shadowBlur = 6; if (A.length) g.fillText("S&P 500", S.x(0), S.line(0, t) + 20); g.shadowBlur = 0; g.font = "12.5px Commissioner, sans-serif"; g.fillStyle = "#9a8bc9"; if (A.length) { const d = Math.round((now - A[0].t) / 3600); g.fillText(d > 48 ? `${it(Math.round(d / 24))} days ago` : `${it(Math.max(1, d))} ${d > 1 ? "hours" : "hour"} ago`, S.x(0), h - 4); g.textAlign = "right"; g.fillText("Now", e, h - 4); }
    if (hot) { const j = A.findIndex(q => q.id === hot.id); if (j >= 0) { const u = S.at(j), x = S.x(u), y = S.line(u, t), y0 = hot.l > 0 ? y - S.tall(hot) * .95 : y + h * .17 * cut(-hot.l * 1.1, .08); g.strokeStyle = "#fff"; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y0, 7, 0, 7); g.stroke(); } }
  }
  function frame(ts) { raf = 0; if (!root || !root.isConnected || document.hidden || !root.offsetWidth) return; if (ts - last > 31) { last = ts; const cv = $("canvas", root); if (seen(cv)) paint(cv); } if (!calm) raf = requestAnimationFrame(frame); }

  // ---------- the words under it ----------
  function words() {
    const s = F.status || {}, run = !RS.off() && (s.running || [])[0], A = list, q = hot || !run && A[A.length - 1], e = q && END[q.end]; put($(".nlw", root), hot || !run ? q ? `<button class="${q.end === "top" ? "g2" : ""}" data-go="exp:${q.id}"><i style="--c:${e[1]}"></i><span><b>${esc(L.brief(q.name))}</b><small>${hot ? `Tested on ${L.dm(q.t)}` : "The newest test"}: ${pc(q.y, 0)} a year${no(q.d) ? "" : `, worst fall ${Math.abs(Math.round(q.d))}%`}</small></span><strong style="color:rgb(${e[1]})">${e[0]}</strong></button>` : "" : `<button data-go="exp:${run.id}"><i style="--c:140,220,255"></i><span><b>${esc(L.brief(run.title))}</b><small>Testing now</small></span><strong>${run.total > 1 ? `${Math.round(100 * run.done / run.total)}%` : ""}</strong></button>`);
  }
  const HTML = `<section class="gwy nl"><header><h3>The northern lights</h3><small>Every ray is one of the newest tests. The higher it reaches, the more it beat the S&amp;P 500.</small></header><canvas role="img" aria-label="The newest tests as rays of light"></canvas><div class="nlk"><span class="g2"><i></i>Discovery</span><span><i style="--c:226,150,255"></i>Promising, not proven</span><span><i style="--c:110,240,190"></i>Better than before</span><span><i style="--c:130,150,240"></i>Not better</span><span><i style="--c:255,120,140"></i>Behind the S&amp;P 500</span></div><div class="nlw"></div></section>`;
  function open(r) {
    root = r; hot = null; W = null; born = {}; T0 = performance.now() / 1000; if (raf) cancelAnimationFrame(raf); raf = 0; const cv = $("canvas", r); let down = 0;
    const near = e => { if (!W || !W.A.length) return null; const b = cv.getBoundingClientRect(), j = Math.floor((e.clientX - b.left - W.x(0)) / (W.x(1) - W.x(0)) * W.A.length), y = e.clientY - b.top; let m = 1e9, w = null; for (let i = j - 3; i <= j + 3; i++) { const q = W.A[i]; if (!q) continue; const dx = Math.abs(W.x(W.at(i)) - (e.clientX - b.left)), g = W.line(W.at(i), 0), yy = q.l > 0 ? g - W.tall(q) * .95 : g + 14, d = dx * 2 + Math.abs(yy - y) * .3; if (d < m) { m = d; w = q; } } return w; }, set = q => { if ((q && q.id) === (hot && hot.id)) return; hot = q; cv.style.cursor = q && !PH ? "pointer" : ""; words(); if (calm) paint(cv); };
    cv.onpointermove = e => { if (e.pointerType !== "touch" || down) set(near(e)); }; cv.onpointerdown = e => { down = 1; set(near(e)); }; cv.onpointerup = cv.onpointercancel = () => { down = 0; }; cv.onpointerleave = e => { down = 0; if (e.pointerType !== "touch") set(null); }; cv.onclick = () => { if (hot && !PH) MP.go("exp:" + hot.id); };
  }
  function tick(r) {
    if (root !== r) open(r); const t = performance.now() / 1000 - T0, was = +L.LS.getItem(SEEN) || 0, A = tests(W ? cut(Math.round(W.w / 8), 44, 200) : PH ? 48 : 180), top = A.reduce((m, q) => Math.max(m, q.t), 0); if (was) for (const q of A) if (q.t > was && !born[q.id]) born[q.id] = Math.max(2.2, t); if (top > was) L.LS.setItem(SEEN, top);
    words(); if (!raf) { if (calm) paint($("canvas", r)); else raf = requestAnimationFrame(frame); }
  }
  return { HTML, tick, recent, tests, test: { get hot() { return hot; }, get W() { return W; }, paint: () => paint($("canvas", root)) } };
})();
