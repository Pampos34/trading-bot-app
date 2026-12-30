// LAB: four pictures of its work, each on its own page under Research: the newest tests as one line (trials.js) on Experiments, the clock on By strategy, the climb on Discoveries, the river on Promising. From idea to portfolio (a river that gets narrower), what is being tried (a clock of the last 48 hours), how good the best one has become (a climb).
// Every number is a real one. The width of the river and the points in it only show the way; the numbers beside them count.
const GZ = (() => {
  const { esc, no, pc, it, few, F, put, model } = L, $ = (q, r) => r.querySelector(q), PH = document.documentElement.classList.contains("ph"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, TAU = Math.PI * 2;
  const C = [[108, 178, 255], [138, 146, 255], [176, 125, 255], [236, 140, 226], [255, 214, 140]], cut = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
  const hue = p => { const q = cut(p) * (C.length - 1), i = Math.min(C.length - 2, Math.floor(q)), t = q - i; return C[i].map((v, k) => Math.round(v + (C[i + 1][k] - v) * t)); }, ink = (p, a) => `rgba(${hue(p)},${a})`;
  let root = null, raf = 0, last = 0, R = null, W = null, U = null, hot = null;

  const NAMES = { "New strategies": "Brand-new strategies", Settings: "Finer settings", "Indicators and filters": "Extra conditions", Combinations: "Strategies joined together", Selling: "Smarter selling", Risk: "Better protection", Timeframes: "Faster or slower trading", Markets: "Other groups of stocks" };

  // ---------- the numbers ----------
  const lead = r => r.lead ?? (r.fair || {}).lead, plain = r => PT.plain(lead(r), "spy");      // the picture is drawn in even steps of growth; the figures are plain differences in % a year, the same as on every other page
  function way() {      // the five stations; a station without a number yet is left out
    const T = (F.status || {}).totals; if (!T) return []; const g = F.god, z = FO.state(), found = T.found || 0, sure = T.proven ?? PT.proven().length, S = [
      ["Tested", T.again ?? T.done, `ideas so far, ${it(T.queued || 0)} next in line`, "res/exp/all"],
      ["Improved", found + (T.trial || 0), "beat the strategy they came from", "res/disc/prom"],
      ["Discoveries", sure, "passed the luck check and the hard test", "res/disc/disc"],
      z && z.rooms ? ["The Forge", z.rooms.length, "the best, made even better", "res/disc/forge"] : null,
      g && g.god ? ["God Portfolio", GD.parts(g).length, "the engine's own team, trading live", "res/god"] : null];
    return S.filter(q => q && !no(q[1]));
  }
  function kinds() {      // which kind of idea works most often; the hard tests check strategies and invent nothing
    const K = {}; for (const [k, w] of Object.entries((F.status || {}).ways || {})) { if (/^(hard|weak|bot)$/.test(k)) continue; const q = K[w.cat] ||= { k: w.cat, n: 0, yes: 0 }; q.n += w.n; q.yes += w.yes; }
    const A = Object.values(K), least = Math.min(20, Math.max(0, ...A.map(q => q.n)) / 10); return A.filter(q => q.n && q.n >= least).map(q => ({ ...q, p: 100 * q.yes / q.n })).sort((a, b) => b.p - a.p);
  }
  function climb() { const A = PT.finds().filter(r => !no(lead(r)) && r.t).sort((a, b) => a.t - b.t); let m = -1e9; const S = A.filter(r => lead(r) > m && ((m = lead(r)), 1)); return { A, S }; }

  // ---------- canvas ----------
  function fit(cv) { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !h) return null; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv._k = ""; } const g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return { g, w, h, d }; }
  const layer = (z, f) => { const c = document.createElement("canvas"); c.width = Math.round(z.w * z.d); c.height = Math.round(z.h * z.d); const g = c.getContext("2d"); g.scale(z.d, z.d); f(g); return c; };
  const star = (g, x, y, r, rgb, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(.16, `rgba(${rgb},${.85 * a})`); q.addColorStop(.45, `rgba(${rgb},${.2 * a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };

  // the river: along it runs u from 0 to 1, across it v from -1 to 1. On the PC it flows to the right, on the phone downwards.
  function bed(z, S) {
    const n = S.length, at = i => (i + .5) / n, most = Math.max(1, ...S.map(q => q[1])), B = (PH ? z.w * .43 : z.h * .46), hw = S.map(q => Math.max(5, B * (q[1] / most) ** .36));
    const wide = u => { const q = u * n - .5, i = Math.floor(q); return q <= 0 ? hw[0] * (1 + .1 * -q) : i >= n - 1 ? hw[n - 1] : hw[i] + (hw[i + 1] - hw[i]) * ease(q - i); }, mid = u => (PH ? z.w : z.h) / 2 + Math.sin(u * 5.2 + .6) * (PH ? 5 : 7);
    return { n, at, wide, pt: (u, v) => { const c = mid(u) + v * wide(u); return PH ? [c, u * z.h] : [u * z.w, c]; } };
  }
  function river(cv, dt) {
    const S = way(), z = fit(cv); if (!z || !S.length) return; const key = [z.w, z.h, S.map(q => q[1])].join(); if (cv._k !== key) {
      cv._k = key; const b = bed(z, S); let R0 = null; R = { b, P: [], face: layer(z, g => {
        const fill = a => { const q = PH ? g.createLinearGradient(0, 0, 0, z.h) : g.createLinearGradient(0, 0, z.w, 0); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, ink(i / 8, a * (i ? 1 : .15) * (1 + i / 9))); return q; };
        g.globalCompositeOperation = "lighter";
        for (const k of [1, .8, .58, .34]) { g.fillStyle = fill(.055); g.beginPath(); for (let i = 0; i <= 120; i++) g.lineTo(...b.pt(i / 120, -k)); for (let i = 120; i >= 0; i--) g.lineTo(...b.pt(i / 120, k)); g.fill(); }
        const f1 = fill(.17), f2 = fill(.34); R0 = [f1, f2];
        S.forEach((q, i) => { const u = b.at(i), [x0, y0] = b.pt(u, -1.02), [x1, y1] = b.pt(u, 1.02); g.save(); g.shadowColor = ink(u, 1); g.shadowBlur = 16 * z.d; g.strokeStyle = ink(u, .95); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); PH ? g.quadraticCurveTo((x0 + x1) / 2, y0 + 12, x1, y1) : g.quadraticCurveTo(x0 + 12, (y0 + y1) / 2, x1, y1); g.stroke(); g.restore(); });
      }) }; R.ink = R0; const N = PH ? 150 : 330; for (let i = 0; i < N; i++) { const u = Math.random(); let p = born(u); while (p.end <= u) p = born(u); R.P.push(p); }; }
    const g = z.g, b = R.b; T0 = performance.now() / 1000, wave = calm ? -1 : (T0 / 5.2) % 1 * 1.35 - .15; g.drawImage(R.face, 0, 0, z.w, z.h); g.globalCompositeOperation = "lighter";
    // the threads sway; a wave of light runs through and lights every station and its number
    const m = PH ? 13 : 23, q0 = PH ? 40 : 64; for (let i = 0; i < m; i++) { const v = -1 + 2 * i / (m - 1); g.lineWidth = i % 4 ? .7 : 1.2; g.strokeStyle = R.ink[i % 4 ? 0 : 1]; g.beginPath(); for (let k = 0; k <= q0; k++) { const u = k / q0; g.lineTo(...b.pt(u, v * (1 + .07 * Math.sin(u * 11 - T0 * 1.5 + i * .5)) + .06 * Math.sin(u * 7 - T0 * 1.1 + i))); } g.stroke(); }
    if (!calm) { const a = cut(wave - .17), e = cut(wave); if (e > a) { const L = PH ? g.createLinearGradient(0, (wave - .17) * z.h, 0, wave * z.h) : g.createLinearGradient((wave - .17) * z.w, 0, wave * z.w, 0); L.addColorStop(0, ink(e, 0)); L.addColorStop(.75, ink(e, .16)); L.addColorStop(.96, ink(e, .42)); L.addColorStop(1, ink(e, 0)); g.fillStyle = L; g.beginPath(); for (let k = 0; k <= 12; k++) g.lineTo(...b.pt(a + (e - a) * k / 12, -1)); for (let k = 12; k >= 0; k--) g.lineTo(...b.pt(a + (e - a) * k / 12, 1)); g.fill(); }
      const B = root.querySelectorAll(".gwys button"); for (let i = 0; i < b.n; i++) { const d = wave - b.at(i), k = d < -.03 ? 0 : d < 0 ? 1 + d / .03 : Math.exp(-d * 9); if (B[i]) B[i].style.setProperty("--g", k.toFixed(2)); if (k > .03) { const [x, y] = b.pt(b.at(i), 0), w = b.wide(b.at(i)), e = (1 - k) * 26; g.strokeStyle = ink(b.at(i), .8 * k); g.lineWidth = 1 + 2.4 * k; g.beginPath(); PH ? g.ellipse(x, y, w + e, 9 + e * .6, 0, 0, 7) : g.ellipse(x, y, 9 + e * .6, w + e, 0, 0, 7); g.stroke(); } } }
    for (let i = 0; i < R.P.length; i++) { const p = R.P[i]; p.u += p.s * dt; let a = Math.min(1, p.u * 9), v = p.v + Math.sin(p.u * 9 + p.f) * .04, c = hue(p.u); if (p.u > p.end) { const q = (p.u - p.end) / .11; a *= 1 - q; v += Math.sign(p.v || 1) * q * q * .55; c = [255, 128, 122]; if (q >= 1) { R.P[i] = born(0); continue; } } if (p.u >= 1) { R.P[i] = born(0); continue; }
      const [x, y] = b.pt(p.u, v), [x2, y2] = b.pt(Math.max(0, p.u - p.s * .22), v); g.strokeStyle = `rgba(${c},${.34 * a})`; g.lineWidth = p.r; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x, y); g.stroke(); g.fillStyle = `rgba(${c.map(k => k + (255 - k) * .45 | 0)},${.95 * a})`; g.beginPath(); g.arc(x, y, p.r, 0, 7); g.fill(); }
    const [x, y] = b.pt(b.at(b.n - 1), 0), t = T0; for (let i = 0; i < 12 && !calm; i++) { const a = TAU * i / 12 + t * .25, l = (PH ? 26 : 40) * (.7 + .5 * Math.sin(t * 2.3 + i * 2.1)); g.strokeStyle = `rgba(${C[4]},.35)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } star(g, x, y, (PH ? 40 : 54) * (1 + (calm ? 0 : .08 * Math.sin(t * 1.7))), C[4]); g.globalCompositeOperation = "source-over";
  }
  const born = u => { const n = R.b.n, k = Math.random(), i = k < .56 ? 0 : k < .74 ? 1 : k < .87 ? 2 : k < .94 ? 3 : 9; return { u, v: (Math.random() * 2 - 1) * .94, s: .07 + Math.random() * .08, r: .7 + Math.random() * 1.1, f: Math.random() * 7, end: i >= n - 1 ? 2 : (i + .5) / n + .01 + Math.random() * .05 }; };

  // the clock: one ray for every hour of the last two days, the newest at the top; the light goes round once in a while
  function clock(cv) {
    const s = F.status, z = fit(cv); if (!z || !s || !s.hours) return; const H = s.hours, n = H.length, A = H.map(q => q[0]).sort((a, b) => a - b), top = Math.max(4, A[Math.floor(n * .94)] || 0), g = z.g, X = z.w / 2, Y = z.h / 2, r1 = Math.min(X, Y) - 3, r0 = r1 * .66, t = performance.now() / 1000, sweep = calm ? 0 : (t * .22) % 1, grow = calm ? 1 : cut((t - (cv._t ||= t)) / 1.6);
    g.lineCap = "round"; g.strokeStyle = "rgba(164,125,255,.16)"; g.lineWidth = 1; for (const r of [r0 - 7, r1]) { g.beginPath(); g.arc(X, Y, r, 0, TAU); g.stroke(); }
    if (!PH) { g.save(); g.setLineDash([2, 9]); g.lineDashOffset = -t * 7; g.strokeStyle = "rgba(200,175,255,.5)"; g.lineWidth = 1.5; g.beginPath(); g.arc(X, Y, r0 - 12, 0, TAU); g.stroke(); g.restore(); }
    for (let k = 0; k < 26 && !calm; k++) { const a = -Math.PI / 2 + TAU * sweep - k * .035; g.strokeStyle = ink(.7, .75 * (1 - k / 26) ** 2); g.lineWidth = 3; g.beginPath(); g.arc(X, Y, r0 - 7, a - .04, a); g.stroke(); } if (!calm) { const a = -Math.PI / 2 + TAU * sweep; star(g, X + Math.cos(a) * (r0 - 7), Y + Math.sin(a) * (r0 - 7), 13, C[3]); }
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 - TAU * (i + .5) / n, v = cut(H[i][0] / top) ** .7, near = 1 - Math.min(1, (((1 - i / n) - sweep + 1) % 1) * 7), w = Math.max(2, TAU * r0 / n * .5), P = (r, k = a) => [X + Math.cos(k) * r, Y + Math.sin(k) * r]; g.lineWidth = w; g.strokeStyle = `rgba(164,125,255,.13)`; g.beginPath(); g.moveTo(...P(r0)); g.lineTo(...P(r1 - 4)); g.stroke(); if (H[i][0]) { const e = r0 + (r1 - 4 - r0) * Math.max(.08, v) * ease(cut(grow * 2.2 - 1.2 * (1 - i / n))) * (calm ? 1 : 1 - .09 * (1 + Math.sin(t * 2.6 + i * 1.7)) / 2 + .1 * near); g.save(); g.shadowColor = ink(.35, 1); g.shadowBlur = (4 + 12 * near) * z.d; g.strokeStyle = ink(.12 + .45 * v, .72 + .28 * near); g.beginPath(); g.moveTo(...P(r0)); g.lineTo(...P(e)); g.stroke(); g.restore(); if (H[i][1]) { g.fillStyle = `rgb(${C[4]})`; g.beginPath(); g.arc(...P(e), w * .5, 0, 7); g.fill(); } } }
  }

  // the climb: every point is an idea that beat the S&P 500, a star is a discovery, the line is the best one so far
  const axis = (z, A) => { const t0 = A[0].t, t1 = Math.max(Date.now() / 1000, A[A.length - 1].t), top = Math.max(5, ...A.map(lead)) * 1.12, y0 = z.h - 22; return { t0, t1, top, y0, x: t => 44 + (z.w - 72) * (t - t0) / Math.max(1, t1 - t0), y: v => y0 - (y0 - 14) * Math.max(0, v) / top }; };
  function rise(cv) {
    const { A, S } = climb(), z = fit(cv); if (!z) return; const g = z.g; if (!A.length) return; const q = axis(z, A), t = performance.now() / 1000, key = [z.w, z.h, A.length, S.length, Math.floor(q.t1 / 600)].join(); if (cv._k !== key) { cv._k = key; U = { q, A, S, face: layer(z, g => {
      g.font = "12px Commissioner, sans-serif"; const one = PT.plain(100, "spy") / (Math.E - 1); g.lineWidth = 1; let low = 1e9; for (const p of [0, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000]) { const y = q.y(100 * Math.log(1 + p / one)); if (y < 14 || low - y < 24) continue; low = y; g.strokeStyle = p ? "rgba(190,170,255,.13)" : "rgba(245,242,255,.42)"; g.beginPath(); g.moveTo(0, Math.round(y) + .5); g.lineTo(z.w, Math.round(y) + .5); g.stroke(); g.fillStyle = "#9a8bc9"; g.textAlign = "left"; if (p) g.fillText(`+${it(p)}%`, 0, y - 5); }
      g.fillStyle = "#d8cdf7"; g.textAlign = "left"; g.fillText("S&P 500", 0, z.h - 6); g.fillStyle = "#9a8bc9"; const days = Math.floor((q.t1 - q.t0) / 86400), d = new Date(q.t0 * 1000); g.textAlign = "center"; const each = Math.max(1, Math.ceil(days / 4)); for (let i = 1; i <= days + 1; i += each) { const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i).getTime() / 1000; if (e < q.t1 && q.x(e) > 62 && q.x(e) < z.w - 22) g.fillText(L.dm(e), q.x(e), z.h - 6); }
      g.globalCompositeOperation = "lighter"; for (const r of A) { if (r.stage === 2) { star(g, q.x(r.t), q.y(lead(r)), 13, C[4]); continue; } g.fillStyle = ink(.1 + .5 * lead(r) / q.top, .55); g.beginPath(); g.arc(q.x(r.t), q.y(lead(r)), 2, 0, 7); g.fill(); }
      const path = () => { g.beginPath(); S.forEach((r, i) => { if (i) g.lineTo(q.x(r.t), q.y(lead(S[i - 1]))); g[i ? "lineTo" : "moveTo"](q.x(r.t), q.y(lead(r))); }); g.lineTo(q.x(q.t1), q.y(lead(S[S.length - 1]))); }; path(); g.lineTo(q.x(q.t1), q.y0); g.lineTo(q.x(S[0].t), q.y0); const f = g.createLinearGradient(0, 14, 0, q.y0); f.addColorStop(0, ink(.72, .34)); f.addColorStop(1, ink(.2, .02)); g.fillStyle = f; g.fill();
      const l = g.createLinearGradient(0, 0, z.w, 0); l.addColorStop(0, ink(0, 1)); l.addColorStop(.55, ink(.55, 1)); l.addColorStop(1, ink(1, 1)); g.save(); g.shadowColor = ink(.6, 1); g.shadowBlur = 14 * z.d; g.strokeStyle = l; g.lineWidth = 2.6; g.lineJoin = "round"; path(); g.stroke(); g.restore(); g.fillStyle = "#fff"; for (const r of S) { g.beginPath(); g.arc(q.x(r.t), q.y(lead(r)), 2.6, 0, 7); g.fill(); }
    }) }; } U.q = q; const go = calm ? 1 : ease(cut((t - (cv._t ||= t)) / 2.4)), xe = q.x(q.t1), xn = q.x(S[0].t) + (xe - q.x(S[0].t)) * go; g.save(); if (go < 1) { g.beginPath(); g.rect(0, 0, xn + 1, z.h); g.clip(); } g.drawImage(U.face, 0, 0, z.w, z.h); g.restore();
    const high = x => { let v = lead(S[0]); for (const r of S) if (q.x(r.t) <= x) v = lead(r); return q.y(v); };
    if (go < 1) { g.globalCompositeOperation = "lighter"; star(g, xn, high(xn), 26, C[4]); g.globalCompositeOperation = "source-over"; return; }
    if (!calm) { g.globalCompositeOperation = "lighter"; A.forEach((r, i) => { const k = Math.sin(t * 1.9 + i * 2.4); if (k > .72) { g.fillStyle = `rgba(255,240,255,${(k - .72) * 2.6})`; g.beginPath(); g.arc(q.x(r.t), q.y(lead(r)) - (k - .72) * 5, 2.2, 0, 7); g.fill(); } });
      const w = (t / 4.4) % 1 * 1.3, x0 = q.x(S[0].t); for (let k = 0; k < 40; k++) { const x = x0 + (xe - x0) * w - k * 2.2; if (x < x0 || x > xe) continue; g.fillStyle = `rgba(255,255,255,${.75 * (1 - k / 40) ** 2})`; g.beginPath(); g.arc(x, high(x), 2.8 * (1 - k / 60), 0, 7); g.fill(); } for (const f of [0, .5]) { const k = (t * .45 + f) % 1; g.strokeStyle = `rgba(${C[4]},${.6 * (1 - k)})`; g.lineWidth = 1.4; g.beginPath(); g.arc(xe, q.y(lead(S[S.length - 1])), 5 + 20 * k, 0, 7); g.stroke(); } g.globalCompositeOperation = "source-over"; } const e = S[S.length - 1]; g.globalCompositeOperation = "lighter"; star(g, q.x(q.t1), q.y(lead(e)), 25 * (1 + (calm ? 0 : .12 * Math.sin(t * 2.1))), C[4]); g.globalCompositeOperation = "source-over"; if (hot) { g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x(hot.t), q.y(lead(hot)), 6, 0, 7); g.stroke(); }
  }

  // ---------- drawing: about 30 pictures a second, only while the page is open and in sight ----------
  const seen = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.bottom > 0 && b.top < innerHeight; };
  function frame(ts) { raf = 0; if (!root || !root.isConnected || document.hidden || !root.offsetWidth) return; if (ts - last > 31) { const dt = Math.min(.08, (ts - last) / 1000); last = ts; paint(dt); } if (!calm) raf = requestAnimationFrame(frame); }
  // the big numbers run up once, when their picture comes in sight
  function count() { for (const e of root.querySelectorAll("[data-n]")) { if (e._d === e.dataset.n) continue; if (calm) { e._d = e.dataset.n; continue; } if (!seen(e)) continue; const k = cut((performance.now() - (e._s ||= performance.now())) / 1500), v = e.dataset.n * (1 - (1 - k) ** 3); e.textContent = e.dataset.f ? pc(v, 1) : it(Math.round(v)); if (k >= 1) e._d = e.dataset.n; } }
  const paint = dt => { count(); for (const [k, f] of [["r", river], ["c", clock], ["u", rise]]) { const cv = $(`canvas.gwy-${k}`, root); if (cv && seen(cv)) f(cv, dt); } };

  // ---------- the page ----------
  function open(r, k) {
    root = r; hot = null; R = U = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } r.innerHTML = { ring: TY.HTML, way: `<section class="gwy gwy1"><header><h3>The journey of a strategy</h3><small>Thousands of ideas go in, only the strongest come out</small></header><div class="gwyw"><canvas class="gwy-r" aria-hidden="true"></canvas><div class="gwys"></div></div></section>`,
      clock: `<section class="gwy gwy2"><header><h3>Inside the Lab</h3><small class="gwyn"></small></header><div class="gwyt"><div class="gwyc"><canvas class="gwy-c" role="img" aria-label="Tests in every hour of the last two days"></canvas><div class="gwym"></div></div><div class="gwyk"></div></div><div class="gwyp"></div></section>`,
      climb: `<section class="gwy gwy3"><header><h3>The record to beat</h3><small>Profit a year above the S&amp;P 500, in past tests</small></header><div class="gwyh"></div><canvas class="gwy-u" role="img" aria-label="The best idea so far, from the first day until now"></canvas><div class="gwyb"></div></section>` }[k]; if (k !== "climb") return;
    const cv = $(".gwy-u", r), near = e => { if (!U) return null; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = 26, w = null; for (const p of U.A) { const d = Math.hypot(U.q.x(p.t) - x, U.q.y(lead(p)) - y) - (U.S.includes(p) ? 5 : 0); if (d < m) { m = d; w = p; } } return w; };
    cv.onpointermove = cv.onpointerdown = e => { const w = near(e); if (w !== hot) { hot = w; cv.style.cursor = w && !PH ? "pointer" : ""; foot(); if (calm) paint(0); } }; cv.onpointerleave = () => { if (hot && !PH) { hot = null; foot(); } }; cv.onclick = () => { if (hot && !PH) MP.go("disc:D" + hot.id); };
  }
  function foot() { const { S } = climb(), e = hot || S[S.length - 1]; put($(".gwyb", root), e ? `<button data-go="disc:D${e.id}"><i></i><span><b>${esc(L.brief(e.name))}</b><small>${hot ? `Found on ${L.dm(e.t)}` : `Holds the record since ${L.dm(e.t)}. After so many tries, part of it is luck.`}${e.stage === 2 ? " A discovery." : " Promising, not proven."}</small></span><strong>${pc(plain(e), 1)}</strong></button>` : ""); }
  // k = which picture stands in r: ring, way, clock or climb
  function tick(r, k) {
    if (!r.firstChild || root !== r) open(r, k); const s = F.status; r.hidden = !s; if (!s) return; const T = s.totals || {}, S = way(), K = kinds(), n = s.inside, run = (s.running || [])[0], other = (s.other || [])[0], { S: U1 } = climb(), off = RS.off();
    if (k === "ring") return TY.tick(r.firstChild);
    if (k === "way") put($(".gwys", r), S.map((q, i) => `<button data-go="${q[3]}" style="--h:${hue((i + .5) / S.length)}"><strong data-n="${q[1]}">${it(q[1])}</strong><b>${q[0]}</b><small>${q[2]}</small></button>`).join(""));
    if (k === "clock") { put($(".gwyn", r), off ? "The test PC is silent" : run ? "Testing right now" : other ? "Getting the next test ready" : "Choosing the next test"); put($(".gwym", r), `<strong data-n="${T.today || 0}">${it(T.today || 0)}</strong><span>tests in<br>24 hours</span>`);
    const M = Math.max(1, ...K.map(q => q.p)); put($(".gwyk", r), `<h4>Which ideas work best</h4>${K.slice(0, 5).map((q, i) => `<div data-tip="${it(q.yes)} of ${it(q.n)} tests beat the strategy they came from"><span>${esc(NAMES[q.k] || q.k)}</span><b>${L.dn(q.p)}</b><i><u style="width:${(100 * q.p / M).toFixed(1)}%"></u></i></div>`).join("")}`);
    const p = run && run.total > 1 ? run.done / run.total : null; put($(".gwyp", r), `${run ? `<div data-go="exp:${run.id}"><span>Testing</span><b>${esc(L.brief(run.title))}</b><i>${no(p) ? "" : `<u style="width:${(100 * p).toFixed(1)}%"></u>`}</i></div>` : (s.queue || [])[0] ? `<div data-go="res/exp/now"><span>Up next</span><b>${esc(L.brief(s.queue[0].title))}</b><i></i></div>` : ""}${n && n.on && n.new < n.all ? `<div data-go="res/exp/now"><span>Tested again with instant trading</span><b>${it(n.new)} of ${it(n.all)}</b><i><u style="width:${(100 * n.new / n.all).toFixed(1)}%"></u></i></div>` : ""}`);
    } if (k === "climb") { const a = U1[0], e = U1[U1.length - 1]; put($(".gwyh", r), e ? `<strong data-n="${plain(e)}" data-f="1">${pc(plain(e), 1)}</strong><span>${e !== a ? `The first record was ${pc(plain(a), 1)} on ${L.dm(a.t)}. It has been broken ${few(U1.length - 1, "time")} since.` : "The first record."}</span>` : `<span>The line begins with the first idea that beats the S&P 500.</span>`); foot(); }
    if (!raf) { if (calm) paint(0); else raf = requestAnimationFrame(frame); }
  }
  return { tick, way, kinds, climb };
})();
