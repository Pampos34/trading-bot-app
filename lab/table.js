// LAB: tables. Every heading of every table sorts, up and down; the choice stays for each table.
//   TB.list(e, o)   a long table: it draws only what is on the screen; on the phone it is swept sideways and the names stay where they are
//   small tables    any block with a row ".hd" above rows of the same shape gets headings that sort, by itself (the watcher at the end)
//   TB.bot(id)      is it one of the strategies Bot 2.0 trades with (read from its own file, so it follows every change); TB.mark(id) = the sign
//   TB.tone(...)    the colours of the galaxy for figures: greener the more they won, redder the more they lost
const TB = (() => {
  const { esc, no, F, LS, need } = L, PH = document.documentElement.classList.contains("ph"), $ = (q, r) => r.querySelector(q);
  const KEY = "lab_sorts", S = (() => { try { return JSON.parse(LS.getItem(KEY)) || {}; } catch (e) { return {}; } })(), keep = () => LS.setItem(KEY, JSON.stringify(S));

  // ---------- the strategies of the bot ----------
  const two = () => { need("bot/two", 120); return F["bot/two"] || null; };
  const six = () => ((two() || {}).strategies || []).map(q => q.id).filter(Boolean), bot = id => six().includes(id), mark = id => (bot(id) ? `<i class="bm" data-tip="Your bot trades with it">BOT</i>` : "") + (((L.model() || { by: {} }).by[id] || {}).strong ? `<i class="sgn" data-tip="Discovery: it passed the luck check and the hard test"></i>` : "");

  // ---------- the colours of the galaxy, one shade for each place among the winners or the losers ----------
  const memo = {};
  function scale(key, vals) {
    const m = memo[key]; if (m && m.v === L.ver) return m; const V = vals().filter(v => !no(v) && isFinite(v)), up = V.filter(v => v > 0).sort((a, b) => a - b), dn = V.filter(v => v < 0).map(v => -v).sort((a, b) => a - b);
    return memo[key] = { v: L.ver, up, dn, top: Math.max(1e-6, up[Math.floor(up.length * .97)] || 0, dn[Math.floor(dn.length * .97)] || 0) };
  }
  const share = (A, v) => { let a = 0, z = A.length; while (a < z) { const m = (a + z) >> 1; A[m] <= v ? a = m + 1 : z = m; } return A.length ? a / A.length : 0; };
  const hue = (s, v) => no(v) || !v ? 0 : Math.sign(v) * (.5 * Math.min(1, (Math.abs(v) / s.top) ** .6) + .5 * share(v > 0 ? s.up : s.dn, Math.abs(v)));
  const css = h => { const k = .4 * (1 - Math.min(1, Math.abs(h))); return `rgb(${(h < 0 ? [255, 132, 120] : [95, 227, 168]).map((a, i) => Math.round(a + ([186, 176, 210][i] - a) * k)).join()})`; };
  const tone = (key, vals, v) => no(v) ? "" : Math.abs(v) < .005 ? "var(--dim)" : css(hue(scale(key, vals), v));
  const star = (key, vals, v) => { if (no(v)) return `<i class="tstar"></i>`; const h = hue(scale(key, vals), v), z = (4 + 4 * Math.max(0, h)).toFixed(1); return `<i class="tstar"><u style="width:${z}px;height:${z}px;background:${css(h)};${h > .35 ? `box-shadow:0 0 ${(9 * h).toFixed(0)}px ${css(h)}` : ""}"></u></i>`; };

  // ---------- the long table ----------
  // one column: [heading, width, cell(x), value(x), explanation]; the first one is the name and stays while the others are swept
  const words = /^(name|nm|fam|frame|kind|ver)$/, sorted = (A, C, [k, z]) => { const f = (C[k] || [])[3]; if (!f) return A; const G = [], N = []; for (const x of A) { const v = f(x); v === null || v === undefined || typeof v === "number" && !isFinite(v) ? N.push(x) : G.push([x, v]); } return G.sort((a, b) => a[1] === b[1] ? (a[0].id < b[0].id ? -1 : 1) : (a[1] < b[1] ? -1 : 1) * z).map(q => q[0]).concat(N); };
  const order = (key, C, def) => { const s = S[key]; return s && C[s[0]] ? s : def; };
  function sweep(e) {      // the headings and the rows move sideways together; the headings stay under the menu
    const h = $(".th", e), v = $(".vl", e); if (!e._s) { e._s = 1; const go = (a, b) => a.addEventListener("scroll", () => { if (Math.abs(a.scrollLeft - b.scrollLeft) > 1) b.scrollLeft = a.scrollLeft; }, { passive: true }); go(h, v); go(v, h); v.addEventListener("scroll", () => e.classList.toggle("hs", v.scrollLeft > 2), { passive: true }); }
    if (PH) { const s = document.getElementById("sb"), t = document.getElementById("tp"), y = Math.round((t ? t.offsetHeight : 0) + (s ? s.offsetHeight : 0)); if (e._y !== y) { e._y = y; h.style.top = y + "px"; } }
  }
  const lay = (C, K, first) => { const w = K.map((k, i) => i ? (C[k][1] || 120) : first); return PH ? { tpl: w.map(q => q + "px").join(" "), w: w.reduce((a, b) => a + b + 12, 4) } : { tpl: w.map((q, i) => i ? q + "px" : `minmax(${first}px,1fr)`).join(" "), w: w.reduce((a, b) => a + b + 14, 40) }; };
  function list(e, o) {
    if (!e._l) { e._l = 1; e.classList.add("tbl", "rkx"); e.innerHTML = `<div class="th"></div><div class="vl" tabindex="0"></div>`; e.addEventListener("click", q => { const b = q.target.closest("[data-tk]"); if (!b) return; const k = b.dataset.tk, s = order(e._o.key, e._o.C, e._o.def); S[e._o.key] = [k, s[0] === k ? -s[1] : words.test(k) ? 1 : -1]; keep(); if (!PH) $(".vl", e).scrollTop = 0; list(e, e._o); }); }
    e._o = o; const s = order(o.key, o.C, o.def), A = e._a = sorted(o.rows, o.C, s), K = o.set, Y = lay(o.C, K, PH ? 176 : 220), h = $(".th", e), v = $(".vl", e);
    L.put(h, `<div class="thr" style="grid-template-columns:${Y.tpl};min-width:${Y.w}px">${K.map(k => `<button data-tk="${k}" class="c-${words.test(k) ? "txt" : "num"}${k === s[0] ? " on " + (s[1] > 0 ? "a" : "z") : ""}"${o.C[k][4] ? ` data-tip="${esc(o.C[k][4])}"` : ""}>${o.C[k][0]}</button>`).join("")}</div>`);
    if (!A.length) { v._v = null; L.put(v, PT.mt(o.none || "Nothing fits.")); return A; } if (!v._v) v._h = null;
    L.long(v, A.length, PH ? 54 : 46, i => `<div class="tr${!PH && PC.open === A[i].id ? " on" : ""}" data-go="${o.go(A[i])}" style="grid-template-columns:${Y.tpl}">${K.map((k, j) => `<span class="c-${j ? words.test(k) ? "txt" : "num" : "name"}">${o.C[k][2](A[i], i + 1)}</span>`).join("")}</div>`, PH ? { page: 1 } : {}); v.firstChild.style.minWidth = Y.w + "px"; sweep(e); return A;
  }

  // ---------- small tables: found by their row of headings; whatever redraws them, the chosen order comes back before it is seen ----------
  const MON = "JanFebMarAprMayJunJulAugSepOctNovDec";
  function worth(t) {      // what a cell means: a number with its sign, a date, or words
    t = t.replace(/\u00a0/g, " ").trim(); if (!t || /^[–—-]$/.test(t)) return null; const d = /^(?:\w{3},? )?(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*(?: (\d{4}))?/.exec(t); if (d) return (+d[3] || new Date().getFullYear()) * 400 + MON.indexOf(d[2]) / 3 * 32 + +d[1];
    const n = /^([+−-]?)\s*[$€]?\s*([+−-]?)(\d[\d,]*(?:\.\d+)?)\s*([kKmM](?![a-z]))?/.exec(t); if (n) return (/[−-]/.test(n[1] + n[2]) ? -1 : 1) * +n[3].replace(/,/g, "") * ({ k: 1e3, m: 1e6 }[(n[4] || "").toLowerCase()] || 1); return t.toLowerCase();
  }
  const SKIP = ".da, .wkr, #hd, .noso";
  function dress(h) {
    if (h._t || h.matches(SKIP) || $("button", h)) return; h._t = 1; const B = h.parentNode, R = []; for (let q = h.nextElementSibling; q; q = q.nextElementSibling) { if (/^(DETAILS|BUTTON|P)$/.test(q.tagName) || q.classList.contains("hd")) break; if (q.children.length < 2) break; R.push(q); }
    const free = R.filter(q => !q.matches(".sum")); if (free.length < 3 || free.length !== R.length) return; const H = [...h.children], key = "s:" + H.map(q => q.textContent.trim()).join("|"), end = R[R.length - 1].nextSibling;
    const put = () => { const s = S[key]; H.forEach((q, i) => { q.classList.toggle("so", !!q.textContent.trim()); q.classList.toggle("a", !!s && s[0] === i && s[1] > 0); q.classList.toggle("z", !!s && s[0] === i && s[1] < 0); }); if (!s) return; const V = new Map(R.map(q => [q, q.children[s[0]] ? worth(q.children[s[0]].dataset.v || q.children[s[0]].textContent) : null])), A = [...R].sort((a, b) => { const x = V.get(a), y = V.get(b); return x === y ? 0 : x === null ? 1 : y === null ? -1 : (typeof x === typeof y ? x < y : typeof x === "number") ? -s[1] : s[1]; }); if (A.some((q, i) => q !== B.children[[...B.children].indexOf(h) + 1 + i])) A.forEach(q => B.insertBefore(q, end)); };
    h.addEventListener("click", e => { const i = H.findIndex(q => q.contains(e.target)); if (i < 0 || !H[i].textContent.trim()) return; e.stopPropagation(); const s = S[key], n = R.some(q => q.children[i] && typeof worth(q.children[i].textContent) === "number"); S[key] = [i, s && s[0] === i ? -s[1] : n ? -1 : 1]; keep(); put(); }); put();
  }
  new MutationObserver(M => { for (const m of M) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.classList.contains("hd")) dress(n); else for (const h of n.querySelectorAll(".hd")) dress(h); } }).observe(document.documentElement, { childList: true, subtree: true });
  // ---------- hold a strategy: a small window with its line, its figures and its stocks ----------
  let tim = 0, box = null, at = null, held = 0; const ROW = ".rkx .tr[data-go], .t3x [data-go]", idOf = v => (/^\w+:([A-Z]\d+)/.exec(v) || [])[1];
  // from which list a strategy was opened: the way to its neighbours
  let from = []; const ids = r => { const e = r.closest(".rkx"); return e ? e._ids || (e._a || []).map(e._o.go) : [...r.parentNode.querySelectorAll("[data-go]")].map(q => q.dataset.go); };
  const hide = () => { if (box) { box.remove(); box = null; } };
  function peek(r) {
    const id = idOf(r.dataset.go); if (!id) return; const { c, pc, us, dn, it } = L, m = L.model(), x = RK.all().find(q => q.id === id) || { id, name: L.name(id), a: m.A[id] }, a = x.a, w = RK.way(x), sp = a && a.run ? RK.vs(x) : null, H = a ? [...new Set(a.pos.map(p => p.s))] : [], f = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`; hide(); box = document.createElement("div"); box.className = "pek";
    box.innerHTML = `<header><b>${esc(x.name || id)}</b><small>${id} ${mark(id)}</small></header>${w ? L.spark(w, 264, 76) : `<p class="mt">Its account has not traded yet.</p>`}<dl>${f("Since the start", a && a.run ? c(a.tot, pc(a.tot, 2)) : "–")}${f("Today", a && a.run ? c(a.day, pc(a.day, 2)) : "–")}${f("To S&P 500", no(sp) ? "–" : c(sp, pc(sp, 2)))}${f("Past test, a year", no(x.y) ? "–" : c(x.y, pc(x.y, 0)))}</dl><p>${H.length ? `Holds ${esc(H.slice(0, 8).join(", "))}${H.length > 8 ? ` and ${it(H.length - 8)} more` : ""}` : "Holds no stock now"}</p><button class="bt" data-go="${r.dataset.go}">Open</button>`;
    document.body.append(box); const R = r.getBoundingClientRect(), h = box.offsetHeight, wd = box.offsetWidth; box.style.left = Math.max(10, Math.min(innerWidth - wd - 10, (at ? at[0] : R.left) - wd / 2)) + "px"; box.style.top = Math.max(10, R.top - h - 10 > 10 ? R.top - h - 10 : Math.min(innerHeight - h - 10, R.bottom + 10)) + "px"; if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
  }
  addEventListener("pointerdown", e => { if (box && !e.target.closest(".pek")) { hide(); held = Date.now(); } const r = e.target.closest(ROW); clearTimeout(tim); if (!r || e.button) return; at = [e.clientX, e.clientY]; tim = setTimeout(() => { held = Date.now() + 1e5; peek(r); }, 420); }, true);
  addEventListener("pointermove", e => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 9) clearTimeout(tim); }, true); for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => { clearTimeout(tim); at = null; if (held > Date.now()) held = Date.now(); }, true); addEventListener("scroll", () => { clearTimeout(tim); }, true);
  addEventListener("contextmenu", e => { if (box || e.target.closest(ROW) && PH) e.preventDefault(); }, true); addEventListener("popstate", hide);
  addEventListener("click", e => { if (e.target.closest(".pek")) { setTimeout(hide); return; } if (Date.now() - held < 350) { e.stopPropagation(); e.preventDefault(); held = 0; return; } const r = e.target.closest(ROW); if (r) from = ids(r); }, true);
  const near = id => { const i = from.findIndex(v => idOf(v) === id); return i < 0 || from.length < 2 ? null : { i, n: from.length, prev: from[i - 1], next: from[i + 1] }; };
  return { near, hide, two, six, bot, mark, tone, star, list, sweep, lay, sorted, worth, S };
})();
