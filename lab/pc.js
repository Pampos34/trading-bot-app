// LAB for Windows (and wide screens): five places and System on the left, the pages of a place above, and a panel on the right in which every strategy,
// day trader, portfolio and experiment opens, wherever it was clicked. Which page is where: map.js.
const PC = document.documentElement.classList.contains("pc") && (() => {
  const { esc, no, pc, dn, it, us, ud, c, few, dm, age, F, FAM, model, name, put } = L, { FLT } = V, { sec, mt, fg } = PT;
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], J = (k, d) => { try { return JSON.parse(L.LS.getItem(k)) ?? d; } catch (e) { return d; } }, SJ = (k, v) => L.LS.setItem(k, JSON.stringify(v));
  const IC = { over: "M3 3h6v8H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 13h6v4H3z", str: "M4 17V9h3v8M8.500 17V4h3v13M13 17v-6h3v6", live: "M2 10h4l2-6 4 12 2-6h4", res: "M8 3v5l-4.500 8h13L12 8V3M7 3h6M6 13h8", test: "M10 5v5l3.500 2M10 2.500a7.500 7.500 0 1 0 .1 0", sys: "M4 6h7M15 6h1M13 4v4M4 14h1M9 14h7M7 12v4" }, ic = k => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
  let at = null, drawn = "", hist = []; const U = J("lab_ui", { tape: "" });
  document.title = "Lab";
  $("#app").innerHTML = `<header id="tp"><div class="wm" data-go="over"><svg viewBox="0 0 22 22" aria-hidden="true"><path d="M2 2h5v5H2zM8.500 2h5v5h-5zM15 2h5v5h-5zM2 8.500h5v5H2zM8.500 8.500h5v5h-5zM2 15h5v5H2z"/><path class="a" d="M15 8.500h5v5h-5zM8.500 15h5v5h-5zM15 15h5v5h-5z"/></svg><b>Lab</b></div><label class="se"><input id="q" placeholder="Search a strategy, a stock or a page" spellcheck="false" autocomplete="off"><kbd>/</kbd></label><div class="cl" id="cl"></div></header><nav id="rl">${MP.PLACES.map(([k, t, s]) => `<button data-go="${k}" class="r-${k}" title="${t}">${ic(k)}<span><b>${t}</b><small>${s}</small></span><em id="n-${k}"></em></button>`).join("")}<div class="ft" id="ft"></div></nav><main id="mn"><header id="hd"></header><div id="ct"></div></main><aside id="dr" class="sheet" hidden></aside><div id="sr" hidden></div>`;
  const mn = $("#mn"), ct = $("#ct"), dr = $("#dr");

  // ---------- the panel: one strategy, day trader, portfolio or experiment; what was opened from inside it can be left again with Back ----------
  let D = null, trail = [];
  function sheet(root, id, tab) {
    const m = model(), T = m.T[id], fd = /^D/.test(id) && !T ? PT.any(id) : null, x = (m.by[id] || {}).found ? null : m.by[id], a = x ? x.a : T ? T.a : m.A[id], d = x ? L.sheet(id) : null;
    const tabs = x ? [["live", "Account"], ["rule", "Rule"], ["check", "Checks"], ["past", "Past test"]] : T ? [["team", "Team"]] : fd ? [["exp", "Experiment"], ["live", "Account"]] : GD.X(id) ? (GD.runs(id) ? [["live", "Account"], ["rule", "Why and how"]] : [["rule", "Why and how"], ["live", "Account"]]) : [["live", "Account"]]; if (!tabs.some(t => t[0] === tab)) tab = tabs[0][0];
    const nm = x ? x.name : name(id), key = [id, tab, a ? a.fills : 0, a ? a.days : 0, d ? 1 : 0, L.books && a && !a.parts && F[partOf(id)] ? 1 : 0, F.equity ? F.equity.days.length : 0, fd ? !!L.exp(fd.id) : 0, F.fair ? F.fair.t : 0].join();
    const body = () => tab === "live" ? PT.account(a, id) + GD.inside(id) : tab === "rule" && GD.X(id) ? GD.rule(id) : tab === "team" ? PT.team(T) : tab === "exp" ? PT.experiment(L.exp(fd.id), fd.id) : !d ? mt("Reading the sheet…") : tab === "rule" ? PT.rule(d) : tab === "check" ? PT.checks(d) : PT.past(d);
    if (root._key !== key || tab === "live" && root._v !== L.ver && !root.querySelector("details[open]") && !root.matches(":hover")) {
      const top = $(".sb", root) ? $(".sb", root).scrollTop : 0, same = root._id === id + tab; root._key = key; root._v = L.ver; root._id = id + tab;
      root.innerHTML = `<header class="sh"><div><code>${id}${x ? `.v${x.v}` : ""}</code>${x ? `<span>${FAM[x.family] || x.family}</span><span>${x.frame}</span>` : ""}<button class="xx" data-close aria-label="Close">×</button></div><h2>${esc(nm)}</h2><div class="tbs">${tabs.map(([k, t]) => `<button data-tab="${k}" class="${k === tab ? "on" : ""}">${t}</button>`).join("")}</div></header><div class="sb">${body()}</div>`;
      if (same) $(".sb", root).scrollTop = top; const h = d && d.hist; PT.charts(root, { a, weekly: tab === "past" && h ? h.weekly : tab === "exp" && L.exp(fd.id) ? L.exp(fd.id).weekly : null, from: h ? h.from : "2020-01-02" });
    } else if (tab === "live" && a) { const b = $(".big", root); if (b) put(b, `<b>${us(a.v)}</b><span>${c(a.usd, `${ud(a.usd)} · ${pc(a.tot, 2)}`)}</span>`); }
    L.watch(a ? a.pos.map(p => p.s) : []);
  }
  const partOf = id => id[0] === "L" ? "acct/" + Math.floor((+id.slice(1) - 1) / 25) : id[0] === "D" ? "acct/d" + Math.floor(+id.slice(1) / 25) : id[0] === "X" ? "acct/x" + Math.floor(+id.slice(1) / 25) : /^[GY]/.test(id) ? "acct/" + id[0].toLowerCase() : "";

  const key = d => d ? d.x ? "E" + d.x : d.id : "";
  function open(d, back) { if (D && key(D) !== key(d) && !back) trail.push(D); if (!D) trail = []; D = { tab: d.past ? "past" : d.day ? "acc" : null, ...d }; dr._key = ""; dr._id = ""; dr._m = ""; dr.innerHTML = ""; tick(); }
  function shut() { D = null; trail = []; dr._key = ""; dr.innerHTML = ""; L.watch([]); tick(); }
  function panel() {
    const on = !!D; if (dr.hidden === on) { dr.hidden = !on; document.body.classList.toggle("dro", on); } if (!on) return; const id = D.id;
    if (D.x) { const d = L.exp(D.x), k = D.x + ":" + !!d + !!F.fair + !!V.archive().length + (F.status || {}).t * !d + (L.bad["more/" + Math.floor(D.x / 25)] || ""); if (dr._key !== k) { const top = dr._id === "E" + D.x && $(".sb", dr) ? $(".sb", dr).scrollTop : 0; dr._key = k; dr._id = "E" + D.x; dr.innerHTML = `<header class="sh"><div><code>E${D.x}</code>${d ? `<span>${esc(d.cat)}</span>` : ""}<button class="xx" data-close aria-label="Close">×</button></div><h2>${esc(d ? d.name : "Experiment " + D.x)}</h2></header><div class="sb">${PT.experiment(d, D.x)}</div>`; if (d) PT.charts(dr, { weekly: d.weekly, name: "This version" }); $(".sb", dr).scrollTop = top; } RS.prog(dr); }
    else if (D.day) { L.hot(); if (dr._m !== id) { dr._m = id; dr.innerHTML = `<header class="sh"><div><code>${id}</code><span>${esc(DT.method(id))}</span><button class="xx" data-close aria-label="Close">×</button></div><h2></h2><div class="tbs"></div></header><div class="sb"></div>`; } put($("h2", dr), esc(DT.name(id))); put($(".tbs", dr), DT.TABS.map(([k, t]) => `<button data-tab="${k}" class="${k === D.tab ? "on" : ""}">${t}</button>`).join("")); DT.fill($(".sb", dr), id, D.tab); }
    else sheet(dr, id, D.tab);
    const h = $(".sh > div", dr), b = $("[data-prev]", dr); if (h && !b && trail.length) h.insertAdjacentHTML("afterbegin", `<button class="bk0" data-prev>Back</button>`);
  }
  dr.addEventListener("click", e => { const q = s => e.target.closest(s); let b; if (q("[data-close]")) shut(); else if (q("[data-prev]")) open(trail.pop(), 1); else if (b = q("[data-tab]")) { D.tab = b.dataset.tab; tick(); } else if (b = q("[data-s]")) go("uni:" + b.dataset.s); });

  // ---------- pages only the wide screen has ----------
  const seg = (id, A, on) => `<div class="sg" data-seg="${id}">${A.map(([k, t]) => `<button data-k="${k}" class="${k === on ? "on" : ""}">${t}</button>`).join("")}</div>`;
  const segs = (r, f) => { r.addEventListener("click", e => { const b = e.target.closest("[data-seg] button"); if (b) { f(b.parentNode.dataset.seg, b.dataset.k); $$("button", b.parentNode).forEach(q => q.classList.toggle("on", q === b)); tick(); } }); };
  const OWN = {
    "live/tape": {
      draw(r) { r.innerHTML = `<div class="lv"><section class="l1"><header><h3>Tape</h3>${seg("tape", [["", "All"], ["buy", "Buys"], ["sell", "Sells"], ["day", "Day trading"]], U.tape)}</header><div class="vl" id="tpl"></div></section><section class="l2"><header><h3>Most held stocks</h3><span class="dim" id="hn"></span></header><div class="tb hld" id="hl1"></div></section><section class="l3"><header><h3>Orders waiting</h3><span class="dim" id="wn"></span></header><div id="wt"></div></section><section class="l4"><header><h3>How the orders were filled</h3></header><div id="qf"></div></section></div>`; segs(r, (s, k) => { U.tape = k; $("#tpl", r).scrollTop = 0; }); },
      tick(r) { const m = model(), s = m.s; if (!s) return put($("#wt", r), mt("Nothing has arrived from the test PC yet.")); const A = s.fills.filter(f => !U.tape || (U.tape === "day" ? (m.by[f[3]] || {}).kind === "day" : f[5] === U.tape)); L.long($("#tpl", r), A.length, 30, i => V.fill(A[i])); if (!A.length) $("#tpl", r).firstChild.firstChild.innerHTML = mt("No orders yet.");
        const H = V.held(); put($("#hn", r), few(H.length, "stock")); put($("#hl1", r), `<div class="hd"><span>Stock</span><span>Accounts</span><span>Money</span><span>Today</span><span>Result</span></div>` + H.slice(0, 40).map(h => `<div data-stock="${h.s}"><span><b>${h.s}</b></span><span>${h.n}</span><span>${us(h.v, 0)}</span><span>${c(h.d, pc(h.d))}</span><span>${c(h.usd, ud(h.usd, 0))}</span></div>`).join(""));
        const W = Object.entries(s.wait), bk = {}; W.forEach(([id, w]) => w[1].forEach(q => { if (q[0] !== "sell") { const b = bk[q[1]] ||= [0, 0]; b[0]++; } else (bk[q[1]] ||= [0, 0])[1]++; })); put($("#wn", r), W.length ? `${few(new Set(W.map(q => q[0].split("/")[0])).size, "account")}, for ${dm(W[0][1][0])} 16:40` : ""); put($("#wt", r), W.length ? `<div class="wts">${Object.entries(bk).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]).slice(0, 80).map(([k, v]) => `<span data-stock="${k}"><b>${k}</b>${v[0] ? `<i class="up">${v[0]}</i>` : ""}${v[1] ? `<i class="dn">${v[1]}</i>` : ""}</span>`).join("")}</div><p class="mt">Green: accounts that want to hold it. Red: accounts that want to sell it.</p>` : mt(PT.NOWAIT()));
        const T = V.count(s.fills.map(f => ({ k: f[9] })), "k"), n = s.n, sum = s.fills.length || 1; put($("#qf", r), fg([["Filled", it(n.fill)], ["Refused", it(n.reject), "no fresh price in time"], ["Decisions", it(n.decision)]]) + `<div class="src">${Object.entries(T).map(([k, v]) => `<div><span>${PT.SRC[k] || k}</span><i><u style="width:${100 * v / sum}%"></u></i><b>${dn(100 * v / sum)}</b></div>`).join("")}</div><p class="mt">Where the price of the last ${it(s.fills.length)} fills came from.</p>`); }
    },
    "live/day": { draw(r) { DT.pc.draw(r); }, tick(r) { L.hot(); DT.pc.tick(r); } },
    "sys/set": { draw(r) { r.innerHTML = `<div class="st0">${setup()}</div>`; wireSet(r); }, tick() {} }
  };

  // ---------- connecting ----------
  let UP = null; if (L.B && L.B.update) L.B.update(u => { UP = u; }); document.addEventListener("click", e => { if (e.target.id === "inst") L.B.install(); });
  let cd = L.code();
  const setup = (first) => `${first ? `<div class="wel"><h1>Lab</h1><p>1,000 strategies, tested on past prices and followed live with shadow money. Connect it once.</p></div>` : ""}${L.B && L.B.fromBot ? sec("Connect with one click", `<p>If the Trading Bot program is open on this PC, it can hand over your connection. It asks you first.</p><button class="bt pr" id="fb">Connect through Trading Bot</button><p class="mt" id="fbm"></p>`) : ""}${sec(L.B && L.B.fromBot ? "Or with a code" : "Connect with a code", `<ol class="steps"><li>In your Trading Bot app open Settings, <b>${L.B ? "Copy to another PC" : "Copy to your PC"}</b>, and type this code:<div class="code">${L.show(cd)}</div></li><li>Paste the text that it makes:<textarea id="im" rows="3" placeholder="TB1.…" spellcheck="false"></textarea><button class="bt" id="ib">Connect</button></li></ol>`)}${first ? "" : sec("This program", `${L.B ? `<div class="rw"><span>Version ${L.B.version}</span><span class="dim">New versions install themselves</span></div>` : ""}<div class="rw"><span>Forget the connection on this device</span><button class="bt" id="fo">Forget</button></div>`)}`;
  function wireSet(r) {
    const q = s => $(s, r), done = () => { cd = L.code(); toast("Connected"); if (r._first) { r._first = 0; go("over"); } else go("set", 1); };
    if (q("#fb")) q("#fb").onclick = async () => { try { L.take(await L.B.fromBot(n => put(q("#fbm"), `The Trading Bot program asks for your permission. It must show the number <b>${esc(n)}</b>.`))); done(); } catch (e) { put(q("#fbm"), esc(L.cap(String(e.message || e).replace(/^.*Error: /, "")))); } };
    q("#ib").onclick = async () => { const b = q("#ib"); b.disabled = true; try { await L.unlock(q("#im").value, cd); done(); } catch (e) { toast("Not connected: " + e.message + "."); } b.disabled = false; };
    if (q("#fo")) q("#fo").onclick = () => { if (q("#fo").dataset.y) L.forget(); else { q("#fo").dataset.y = 1; q("#fo").textContent = "Press again to forget"; } };
  }


  // ---------- frame ----------
  let tT = 0; const toast = t => { const e = $("#toast"); e.textContent = t; e.className = "on"; clearTimeout(tT); tT = setTimeout(() => e.className = "", 4200); };
  const path = a => a ? [a.p, a.t, a.c].filter(Boolean).join("/") : "";
  function go(v, again) {
    if (String(v).startsWith("stock:")) { RK.clear(); FLT.q = v.slice(6); return go("str/rank/all"); } const a = MP.read(v); if (!a) return; if (a.x || a.id) { if (!at) at = MP.read("over"); return open(a); }
    if (at && !again && path(at) !== path(a)) hist.push(path(at)); if (at && path(at) !== path(a) && D) { D = null; trail = []; dr._key = dr._id = dr._m = ""; dr.innerHTML = ""; L.watch([]); } at = a; drawn = ""; tick();
  }
  function head() { const P = MP.PLACES.find(p => p[0] === at.p), C = MP.PARTS[at.p + "/" + at.t], tab = (A, on, pre, cls) => `<nav class="${cls}">${A.map(([k, t]) => `<button data-go="${pre + k}" class="${k === on ? "on" : ""}">${t}</button>`).join("")}</nav>`; put($("#hd"), P[3].length ? `<div><h1>${P[1]}</h1>${tab(P[3], at.t, at.p + "/", "hd1")}</div>${C ? tab(C, at.c, `${at.p}/${at.t}/`, "hd2") : ""}` : ""); dr.classList.toggle("ov1", /^(over|chem)$/.test(at.t || at.p)); $$("#rl [data-go]").forEach(b => b.classList.toggle("on", b.dataset.go === at.p)); }
  function tick() {
    if (!L.cfg().token) { if (!ct._w) { ct._w = 1; document.body.classList.add("nocon"); put($("#hd"), ""); ct.innerHTML = `<div class="st0 first">${setup(1)}</div>`; ct._first = 1; wireSet(ct); } return; } if (ct._w) { ct._w = 0; drawn = ""; document.body.classList.remove("nocon"); }
    const k = path(at), S = MP.page(at, OWN); panel(); if (drawn !== k) { drawn = k; head(); ct.innerHTML = `<div class="pg p-${at.p} p-${at.t || at.p}"></div>`; S.draw(ct.firstChild, at.c); }
    try { S.tick(ct.firstChild); } catch (e) { console.error(e); } top();
  }
  function top() { const o = L.open(), t = new Date(), s = F.shadow, bad = PT.state().filter(q => q[1] === "off"), z = q => t.toLocaleTimeString("en-GB", { timeZone: q, hour: "2-digit", minute: "2-digit" }), n = MD.count();
    put($("#cl"), `<span>New York <b>${z("America/New_York")}</b></span><span>Athens <b>${z("Europe/Athens")}</b></span><span class="mk ${o ? "on" : ""}"><i></i>${o ? "Market open" : "Market closed"}</span>`); put($("#n-sys"), bad.length ? `<i class="bad"></i>` : ""); put($("#n-str"), n ? it(n.all) : "");
    put($("#ft"), `${UP && UP.state === "ready" ? `<button class="bt pr" id="inst">Update to ${esc(UP.version)} now</button>` : UP && UP.state === "loading" ? `<div>Version ${esc(UP.version)} is on its way</div>` : ""}<div data-go="sys/state" class="${bad.length ? "bad" : ""}">${bad.length ? `${esc(bad[0][0])}: ${esc(bad[0][2])}` : s ? `Updated ${age(s.t)} ago` : L.fault === "wait" ? "Waiting for the test PC" : "Reading…"}</div>`); }
  // search
  const sr = $("#sr"), qi = $("#q"); let hits = [], hi = 0; const list = () => { sr.hidden = false; sr.innerHTML = hits.length ? hits.map((h, i) => `<div class="${i === hi ? "on" : ""}" data-i="${i}"><b>${esc(h[1])}</b><code>${h[2]}</code></div>`).join("") : mt("Nothing found."); }, seek = () => { if (!qi.value.trim()) { sr.hidden = true; return; } hits = MP.seek(qi.value); hi = 0; list(); }, take = i => { go(hits[i][0]); qi.value = ""; sr.hidden = true; qi.blur(); };
  qi.oninput = seek; qi.onfocus = seek; qi.onkeydown = e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); hi = Math.max(0, Math.min(hits.length - 1, hi + (e.key === "ArrowDown" ? 1 : -1))); list(); } if (e.key === "Enter" && hits[hi]) take(hi); if (e.key === "Escape") { qi.value = ""; sr.hidden = true; qi.blur(); } }; sr.onmousedown = e => { const b = e.target.closest("[data-i]"); if (b) take(+b.dataset.i); }; qi.onblur = () => setTimeout(() => sr.hidden = true, 150);
  document.addEventListener("click", e => { const b = e.target.closest("[data-go]"), o = e.target.closest("[data-open]"), f = e.target.closest(".fl[data-s]"), k = e.target.closest("[data-stock]"); if (b) go(b.dataset.go); else if (o) go("uni:" + o.dataset.open); else if (f) go("uni:" + f.dataset.s); else if (k) go("stock:" + k.dataset.stock); });
  document.addEventListener("keydown", e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key === "/" || (e.ctrlKey && e.key === "k")) { e.preventDefault(); qi.focus(); } else if (e.altKey && e.key === "ArrowLeft" && hist.length) go(hist.pop(), 1); else if (e.key === "Escape" && D) shut(); else if (/^[1-6]$/.test(e.key) && !e.ctrlKey && !e.altKey) go(MP.PLACES[e.key - 1][0]); else if (/^Arrow(Up|Down)$/.test(e.key) && D && at.t === "rank") { const A = $$(".rkx .tr"), i = A.findIndex(q => q.classList.contains("on")), n = A[i + (e.key === "ArrowDown" ? 1 : -1)]; if (i >= 0 && n) { e.preventDefault(); trail = []; D = null; go(n.dataset.go); n.scrollIntoView({ block: "nearest" }); } } });
  const tp = $("#tip"); document.addEventListener("pointerover", e => { const t = e.target.closest("[data-tip]"); if (!t) { tp.className = ""; return; } tp.textContent = t.dataset.tip; tp.className = "on"; const R = t.getBoundingClientRect(), w = tp.offsetWidth, h = tp.offsetHeight; tp.style.left = Math.max(8, Math.min(innerWidth - w - 8, R.left + R.width / 2 - w / 2)) + "px"; tp.style.top = (R.top - h - 8 < 4 ? R.bottom + 8 : R.top - h - 8) + "px"; });
  let rs = 0; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { if (ct.firstChild) ct.firstChild._d = ""; dr._key = ""; tick(); }, 120); });
  let v0 = -1, tk = 0; L.on(() => { if (v0 !== L.ver) { v0 = L.ver; clearTimeout(tk); tk = setTimeout(tick, 80); } }); setInterval(() => { if (!document.hidden) tick(); }, 1000);
  return { go, tick, shut, start() { L.start(); go(location.hash.slice(1) || "over"); if (!at) go("over"); }, get open() { return key(D); }, get view() { return path(at); } };
})();
if (PC) PC.start();
