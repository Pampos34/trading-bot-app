// CHEMISTRY: every strategy as a point in space, close to those that earned like it, and how the group of about ten is built from them.
// The research PC builds the group by itself (bot/research/group.py); this page plays it, one new member after the other.
// Nothing here is decoration: place = how alike, colour = profit a year, line = how much two parts move together, ring = growth of the mix.
const CH = (() => {
  const { esc, no, pc, dn, it, cl, c, dm, F, model, FAM, heat } = L, $ = (q, r) => r.querySelector(q), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const PLAY = 13, CATCH = 1.4, BOND = 2.6, RUN = 9.5;      // seconds: parts light up, lines grow, the years run, a pause
  let D = null, src = null, now = 0, t0 = 0, last = 0, yaw = .6, tilt = .32, held = 0, raf = 0, root = null, pic = {}, hot = null, spots = [], mixes = {};

  // ---------- the file ----------
  function data() {
    const f = F.chemistry; if (!f || !f.ids) return null; if (src === f) return D; const b = atob(f.r), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    const W = f.weeks.length, R = new Int16Array(u.buffer), at = {}; f.ids.forEach((id, i) => at[id] = i); src = f; mixes = {}; const G = (f.group || {}).steps || [], A = G.slice(1).map((s, i) => ({ m: G.slice(0, i + 2).map(q => q.id), add: s.id, y: s.group[0], d: s.group[1], py: G[i].group[0], pd: G[i].group[1], ay: s.alone[0], ad: s.alone[1], lead: s.lead })); now = Math.max(0, Math.min(now, A.length - 1));
    D = { f, rows: A, W, at, week: (i, k) => R[i * W + k] / 1e4 }; labels(); return D;
  }
  // families that really stand together get their name in the space; the others are spread out and stay unnamed
  function labels() { const by = model().by, G = {}; D.f.ids.forEach((id, i) => { const x = by[id]; if (x && x.family) (G[x.family] ||= []).push(D.f.at[i]); }); const mid = A => [0, 1, 2].map(k => A.map(p => p[k]).sort((a, b) => a - b)[A.length >> 1]);
    D.named = Object.entries(G).filter(([, A]) => A.length > 11).map(([k, A]) => { const m = mid(A), far = A.map(p => Math.hypot(...p.map((v, i) => v - m[i]))).sort((a, b) => a - b)[A.length >> 1]; return { k, m, far }; }).sort((a, b) => a.far - b.far).slice(0, 7).filter((q, i, Z) => !Z.slice(0, i).some(z => Math.hypot(...z.m.map((v, j) => v - q.m[j])) < 420)); D.fams = Object.keys(G).length; }
  // one mix, worked out from the weekly values: equal parts, divided again every week, the cost of that taken off
  function mix(q) {
    const key = q.m.join(); if (mixes[key]) return mixes[key]; const I = q.m.map(m => D.at[m]), n = I.length, g = [1], P = I.map(() => [1]); if (I.some(i => i === undefined)) return null;
    for (let k = 0; k < D.W; k++) { const r = I.map(i => D.week(i, k)), m = r.reduce((a, b) => a + b, 0) / n, move = r.reduce((a, v) => a + Math.abs((1 + v) / (1 + m) - 1) / n, 0); g.push(g[k] * (1 + m - move * D.f.cost)); I.forEach((_, j) => P[j].push(P[j][k] * (1 + r[j]))); }
    const cor = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { let x = 0, y = 0, xx = 0, yy = 0, xy = 0; for (let k = 0; k < D.W; k++) { const u = D.week(I[a], k), v = D.week(I[b], k); x += u; y += v; xx += u * u; yy += v * v; xy += u * v; } const N = D.W; cor.push([a, b, (xy - x * y / N) / Math.sqrt((xx - x * x / N) * (yy - y * y / N) || 1)]); }
    return mixes[key] = { g, P, cor };
  }
  const rows = () => D ? D.rows : [], nm = id => L.name(id);
  const clock = () => performance.now() / 1000 - t0, play = i => { now = i; t0 = performance.now() / 1000; if (root) panel(true); };

  // ---------- the text beside the space ----------
  const own = q => { const k = [...q.m].sort().join(); return Object.values(model().T).find(t => t.by === "chem" && t.members.map(m => m[0]).sort().join() === k) || null; };
  function live(q) { const T = own(q); if (T) return T.a && T.a.since && T.a.days ? T.a.tot : null; const A = q.m.map(id => (model().by[id] || {}).a).filter(a => a && a.since && a.days); return A.length === q.m.length ? A.reduce((s, a) => s + a.tot, 0) / A.length : null; }
  const big = n => n >= 1e6 ? `${Math.round(n / 1e6)} million` : it(n);
  function panel(force) {
    const q = rows()[now]; if (!q || !root) return; const v = live(q), T = own(q), key = [now, T ? T.id : "", no(v) ? "" : v.toFixed(2), D.f.until].join(); if (!force && root._pk === key) return; root._pk = key;
    L.put($(".chq", root), `<header><h3>${now ? `Member ${q.m.length} of ${rows().length + 1} joins` : "The first two"}</h3><span class="wd w-past" data-tip="The real past, once. Single strategies show the average of ten tests elsewhere, so their figures can differ.">Past test</span></header><ul class="chn">${q.m.slice(now ? -1 : 0).map(id => `<li data-s="${id}"><i></i>${esc(nm(id))}</li>`).join("")}</ul>
      <div class="chv"><div><span>The group</span><b>${c(q.y, pc(q.y))}</b><small>a year, before ${pc(q.py)}</small></div><div><span>The new one alone</span><b>${pc(q.ay)}</b><small>drop ${dn(q.ad)}</small></div><div><span>Deepest drop</span><b>${dn(q.d)}</b><small>before ${dn(q.pd)}</small></div></div>
      <div class="chg"></div><p class="che ${q.d > q.pd ? "yes" : "nay"}">${q.d > q.pd ? "The drops became smaller." : "The drops became deeper."} The group was chosen with these same years, so it looks better here than it will be.${no(v) ? "" : ` Live so far: ${c(v, pc(v, 2))}.`}${T ? ` <button class="mr" data-s="${T.id}">Its shadow account</button>` : ""}</p>`);
    root.querySelectorAll(".chl [data-r]").forEach((e, i) => { e.classList.toggle("on", i === now); if (i === now && force && e.parentNode.scrollHeight > e.parentNode.clientHeight) e.parentNode.scrollTop = Math.max(0, e.offsetTop - e.parentNode.clientHeight / 2); }); graph(1e9);
  }
  const list = () => rows().map((q, i) => `<button data-r="${i}"><span>${i ? "+ " + esc(nm(q.add)) : q.m.map(id => esc(nm(id))).join(" + ")}</span><b>${pc(q.y)}</b><i class="${q.d > q.pd ? "yes" : "nay"}" data-tip="${q.d > q.pd ? "The group's drops became smaller" : "The group's drops became deeper"}"></i></button>`).join("");
  function facts() { const g = D.f.group || {}, t = g.test || [], Y = g.years || [], won = Y.filter(q => q[1] > q[2]).length; return `<div><span>Strategies to choose from</span><b>${it(D.f.ids.length)}</b><small>at most ${g.each || 3} of one family</small></div><div data-tip="${esc(Y.map(q => `${q[0]}: ${pc(q[1], 0)}, S&P 500 ${pc(q[2], 0)}`).join(" · "))}"><span>This way of choosing, tested</span><b>${pc(t[0])} a year</b><small>chosen every January since 2020, S&P 500 ${pc(t[1])}</small></div><div><span>Ahead of the S&P 500</span><b>in ${won} of ${Y.length} years</b><small>with the days before each January only</small></div><div><span>The space tells the truth</span><b>${D.f.kept}%</b><small>of the nearest are truly alike</small></div>`; }

  // ---------- the growth of the mix and its parts, drawn while the years run ----------
  function graph(upto) {
    const el = $(".chg", root), q = rows()[now], m = q && mix(q); if (!el || !m) return; const W = el.clientWidth, H = el.clientHeight, dpr = devicePixelRatio || 1; if (!W) return; let cv = el.firstChild; if (!cv) { cv = document.createElement("canvas"); el.append(cv); } if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; }
    const g = cv.getContext("2d"), n = Math.max(2, Math.min(m.g.length, Math.round(upto))), all = [m.g, ...m.P], lo = Math.log(Math.min(...all.map(a => Math.min(...a)))), hi = Math.log(Math.max(...all.map(a => Math.max(...a)))), R = 46, X = i => i / (m.g.length - 1) * (W - R), Y = v => H - 17 - (Math.log(v) - lo) / (hi - lo || 1) * (H - 27);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.font = "12px PlexC, sans-serif"; g.textBaseline = "middle"; const ex = X(D.f.exam + 1); g.fillStyle = "#8c98f70f"; g.fillRect(ex, 0, W - R - ex, H - 17); g.fillStyle = "#84929d"; g.fillText("Exam", ex + 5, 9);
    let yr = ""; D.f.weeks.forEach((w, i) => { const y = w.slice(0, 4); if (y !== yr) { yr = y; const x = X(i); g.fillStyle = "#1d252d"; g.fillRect(x, 0, 1, H - 17); g.fillStyle = "#84929d"; if (x < W - R - 24) g.fillText(y, x + (i ? 3 : 0), H - 7); } });
    const path = (a, col, w) => { g.beginPath(); for (let i = 0; i < n; i++) i ? g.lineTo(X(i), Y(a[i])) : g.moveTo(X(0), Y(a[0])); g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "round"; g.stroke(); }; m.P.forEach(a => path(a, "#55626c", 1)); path(m.g, "#8c98f7", 2);
    const v = m.g[n - 1], x = X(n - 1), y = Y(v); g.fillStyle = "#8c98f7"; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.fillStyle = "#e3e9ed"; g.font = "500 13px PlexC, sans-serif"; g.fillText(`×${v < 10 ? v.toFixed(1) : Math.round(v)}`, Math.min(x + 7, W - R + 7), Math.max(9, Math.min(H - 26, y)));
  }

  // ---------- the space ----------
  const COL = q => pic[q.join()] ||= (() => { const s = document.createElement("canvas"); s.width = s.height = 64; const g = s.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, `rgba(${q.map(v => Math.min(255, v + 60))},1)`); r.addColorStop(.16, `rgba(${q},1)`); r.addColorStop(.24, `rgba(${q},.30)`); r.addColorStop(.55, `rgba(${q},.07)`); r.addColorStop(1, `rgba(${q},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return s; })();
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function space() {
    const el = $(".chs", root), cv = el && el.firstChild; if (!cv) return; const W = el.clientWidth, H = el.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!W || !H) return; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext("2d"), t = calm ? RUN : clock(), q = rows()[now], m = q && mix(q), by = model().by, S = Math.min(W * .56, H * .66) / 1000, cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    const pr = p => { const x = p[0] * cy + p[2] * sy, z = p[2] * cy - p[0] * sy, y = p[1] * ct - z * st, d = p[1] * st + z * ct, k = 3200 / (3200 + d); return [W / 2 + x * S * k, H / 2 + y * S * k, d, k]; };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const mem = new Set(q ? q.m : []), on = ease(t / CATCH), off = 1 - ease((t - PLAY + .9) / .9), lit = on * off;
    if (!D.col || D.colv !== F.universe) { D.colv = F.universe; const V = D.f.ids.map(id => (by[id] || {}).y), T = V.filter(v => !no(v)).map(Math.abs).sort((a, b) => a - b), top = T[Math.floor(T.length * .95)] || 1; D.top = top; D.col = V.map(v => heat(no(v) ? null : Math.round(v / top * 8) / 8 * top, top).map((k, i) => Math.round(k * .92 + [20, 24, 28][i]))); }
    spots = D.f.at.map((p, i) => [...pr(p), i]).sort((a, b) => b[2] - a[2]);
    for (const [x, y, d, k, i] of spots) { if (mem.has(D.f.ids[i])) continue; const near = Math.max(0, Math.min(1, .5 - d / 2200)), r = (5.5 + 9.5 * near) * k * Math.min(1.35, Math.max(.75, S * 2.2)); g.globalAlpha = (.22 + .78 * near) * (1 - .42 * lit); g.drawImage(COL(D.col[i]), x - r, y - r, 2 * r, 2 * r); }
    g.globalAlpha = 1; g.font = "500 12px PlexC, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const away = m && lit > .02 ? [...q.m.map(id => pr(D.f.at[D.at[id]])), pr([0, 1, 2].map(k => q.m.reduce((a, id) => a + D.f.at[D.at[id]][k], 0) / q.m.length))] : []; for (const f of D.named) { const [x, y, d] = pr(f.m); if (away.some(p => Math.abs(p[0] - x) < 130 && Math.abs(p[1] - y) < 44)) continue; g.globalAlpha = Math.max(.25, .8 - d / 1600) * (1 - .35 * lit); g.fillStyle = "#c3ccd3"; const s = (FAM[f.k] || f.k).toUpperCase(); g.letterSpacing = "1.6px"; g.fillText(s, x, y); g.letterSpacing = "0px"; } g.globalAlpha = 1;
    if (m) {
      const P = q.m.map(id => pr(D.f.at[D.at[id]])), mid = [0, 1, 2].map(k => q.m.reduce((a, id) => a + D.f.at[D.at[id]][k], 0) / q.m.length), M = pr(mid);
      // how much two parts move together: the stronger, the thicker the line
      const N = q.m.length; for (const [a, b, v] of m.cor) { if (N > 3 && b !== N - 1) continue; const e = ease((t - CATCH) / (BOND - CATCH)) * off; if (e <= 0) continue; const A = P[a], B = P[b], w = Math.max(.7, 5.5 * Math.max(0, v)); g.strokeStyle = `rgba(140,152,247,${.75 * off})`; g.lineWidth = w; const cx = (A[0] + B[0]) / 2, yy = (A[1] + B[1]) / 2, h = e / 2; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(A[0] + (B[0] - A[0]) * h, A[1] + (B[1] - A[1]) * h); g.moveTo(B[0], B[1]); g.lineTo(B[0] + (A[0] - B[0]) * h, B[1] + (A[1] - B[1]) * h); g.stroke(); if (N < 4 && e > .95 && Math.hypot(A[0] - B[0], A[1] - B[1]) > 90) { const s = `${Math.round(100 * v)}% alike`; g.font = "12px PlexC, sans-serif"; const tw = g.measureText(s).width + 12; g.fillStyle = "#0a0e12e6"; g.fillRect(cx - tw / 2, yy - 9, tw, 18); g.fillStyle = "#b9c1f9"; g.fillText(s, cx, yy + .5); } }
      // the ring: how much the mix has grown at this moment of the years
      const f = ease((t - BOND) / .5) * off, n = Math.max(2, Math.min(m.g.length, 2 + (t - BOND) / (RUN - BOND) * (m.g.length - 2))), v = m.g[Math.round(n) - 1], end = Math.max(...m.g); if (f > 0) { const r = 9 + Math.min(48, S * 105) * Math.max(0, Math.log(Math.max(1, v)) / Math.log(Math.max(2, end))), h = g.createRadialGradient(M[0], M[1], 0, M[0], M[1], r); h.addColorStop(0, `rgba(140,152,247,${.05 * f})`); h.addColorStop(.8, `rgba(140,152,247,${.13 * f})`); h.addColorStop(1, `rgba(140,152,247,${.34 * f})`); g.fillStyle = h; g.beginPath(); g.arc(M[0], M[1], r, 0, 7); g.fill(); g.strokeStyle = `rgba(201,207,252,${.95 * f})`; g.lineWidth = 1.4; g.stroke(); }
      const box = []; P.map((p, j) => [p, j]).sort((a, b) => a[0][1] - b[0][1]).forEach(([p, j]) => { const id = q.m[j], r = (13 + 17 * lit) * p[3]; g.globalAlpha = 1; g.drawImage(COL(D.col[D.at[id]]), p[0] - r, p[1] - r, 2 * r, 2 * r); if (lit < .05) return; g.globalAlpha = lit; if (q.m.length > 3 && j !== q.m.length - 1) return; g.strokeStyle = "#e3e9ed"; g.lineWidth = 1.2; g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.stroke(); let s = nm(id); g.font = "500 13.5px PlexC, sans-serif"; const most = Math.min(230, W * .5); while (g.measureText(s).width > most && s.length > 8) s = s.slice(0, -2).trimEnd() + "…"; const tw = g.measureText(s).width, right = p[0] >= M[0], x = Math.max(6, Math.min(W - tw - 6, right ? p[0] + 16 : p[0] - 16 - tw)); let y = p[1]; if (x < p[0] + 12 && p[0] - 12 < x + tw) y += p[1] < M[1] ? -23 : 23; y = Math.max(40, Math.min(H - 14, y)); while (box.some(b => Math.abs(b[1] - y) < 19 && x < b[0] + b[2] && b[0] < x + tw)) y += 19; box.push([x, y, tw]); g.textAlign = "left"; g.fillStyle = "#0a0e12c8"; g.fillRect(x - 5, y - 10, tw + 10, 20); g.fillStyle = "#e3e9ed"; g.fillText(s, x, y); g.textAlign = "center"; }); g.globalAlpha = 1;
      if (t < RUN + .3 || calm) graph(calm ? 1e9 : t < BOND ? 2 : n); const yr = $(".chy", root); if (yr) L.put(yr, t < BOND && !calm ? "" : `<b>${D.f.weeks[Math.min(D.W, Math.round(n)) - 1 - (Math.round(n) > D.W ? 1 : 0)].slice(0, 4)}</b>`);
    }
    if (hot !== null) { const s = spots.find(q => q[4] === hot); if (s) { g.strokeStyle = "#e3e9ed"; g.lineWidth = 1.2; g.beginPath(); g.arc(s[0], s[1], 8, 0, 7); g.stroke(); } }
  }
  function frame(ts) {
    raf = 0; if (!root || !root.isConnected || !D) return; if (!document.hidden && ts - last > 30) { const dt = Math.min(.1, (ts - last) / 1000); last = ts; if (!held && !calm) yaw += dt * .045; if (!calm && clock() > PLAY && rows().length) play((now + 1) % rows().length); space(); }
    if (!calm) raf = requestAnimationFrame(frame);
  }

  // ---------- the page ----------
  function draw(r) {
    root = r; r._pk = ""; r._k = ""; r.innerHTML = `<div class="ch"><div class="chs"><canvas></canvas><div class="ck0"><span>Close together = earned alike</span><span class="chk">−<i></i>+ profit a year</span></div><div class="chy"></div><div class="ct"></div></div><section class="chq"></section><section class="chl"><header><h3>How the group is built</h3><small><i class="yes"></i>smaller drops</small></header><div class="chl0"></div></section><section class="chf"></section></div>`;
    const cs = $(".chs", r), cv = cs.firstChild, tip = $(".ct", r); let from = null;
    const find = e => { const R = cv.getBoundingClientRect(), x = e.clientX - R.left, y = e.clientY - R.top; let b = null, m = 144; for (const s of spots) { const d = (s[0] - x) ** 2 + (s[1] - y) ** 2; if (d < m && s[2] < 700) { m = d; b = s; } } return b; };
    cv.onpointerdown = e => { from = [e.clientX, e.clientY, yaw, tilt, 0]; if (e.pointerType === "mouse") cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (from) { const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.abs(dx) + Math.abs(dy) > 4) from[4] = 1; yaw = from[2] - dx * .006; if (e.pointerType === "mouse") tilt = Math.max(-1.2, Math.min(1.2, from[3] - dy * .006)); held = 1; tip.style.display = "none"; if (calm) space(); return; } const s = e.pointerType === "mouse" ? find(e) : null; hot = s ? s[4] : null; held = s ? 1 : 0; cv.style.cursor = s ? "pointer" : "grab"; if (!s) { tip.style.display = "none"; return; }
      const id = D.f.ids[s[4]], x = model().by[id] || {}; tip.innerHTML = `<em>${id}</em><strong>${esc(nm(id))}</strong><div>A year, past test <b class="${cl(x.y)}">${pc(x.y)}</b></div>`; tip.style.display = "block"; tip.style.left = Math.max(6, Math.min(cs.clientWidth - tip.offsetWidth - 6, s[0] + 14)) + "px"; tip.style.top = Math.max(6, Math.min(cs.clientHeight - tip.offsetHeight - 6, s[1] + 14)) + "px"; if (calm) space(); };
    cv.onpointerup = cv.onpointercancel = e => { const f = from; from = null; held = 0; if (f && !f[4] && e.type === "pointerup") { const s = find(e); if (s) CH.open(D.f.ids[s[4]]); } }; cv.onpointerleave = () => { hot = null; held = 0; tip.style.display = "none"; };
    r.onclick = e => { const b = e.target.closest("[data-r]"), s = e.target.closest("[data-s]"); if (b) { play(+b.dataset.r); if (calm) space(); } else if (s) CH.open(s.dataset.s); };
  }
  function tick(r) {
    L.need("chemistry", 1800); root = r; const ok = data(); if (!ok) { L.put($(".chq", r), PT.mt("The Lab builds the group on the research PC. It arrives here by itself.")); r.firstChild.classList.add("none"); return; } r.firstChild.classList.remove("none");
    if (r._k !== D.f.until + rows().length + (F.universe ? 1 : 0)) { r._k = D.f.until + rows().length + (F.universe ? 1 : 0); labels(); L.put($(".chl0", r), list()); L.put($(".chf", r), facts()); if (rows().length) play(now); else L.put($(".chq", r), PT.mt("The group is built when the 1,000 strategies are tested.")); } panel(); if (calm) space(); else if (!raf) raf = requestAnimationFrame(frame);
  }
  return { draw, tick, open: () => {}, at: (i, s) => { play(i); t0 -= s; space(); } };
})();
