// The frame of the Windows program: menu, search, keyboard, tray, own windows. All numbers come from the phone app's own code above.
const DK = (() => {
  const B = window.DKB, POP = location.hash.startsWith("#pop=") ? decodeURIComponent(location.hash.slice(5)) : null;
  const G = (k, d = "") => { const v = LS.getItem("dk_" + k); return v === null ? d : v; }, S = (k, v) => LS.setItem("dk_" + k, v);
  const J = (k, d) => { try { return JSON.parse(G(k)) || d; } catch (e) { return d; } }, SJ = (k, v) => S(k, JSON.stringify(v));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
  const P2 = {
    exp: "M12 3.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8M5.500 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18.500 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6M10 11 7 15.500M14 11l3 4.500", labx: "M9 3h6M10 3v6L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9V3M7.5 14h9",
    home: "M3 11l9-8 9 8M5 10v10h14V10", pos: "M4 6h16M4 12h16M4 18h10", trades: "M7 4v14M4 15l3 3 3-3M17 20V6M14 9l3-3 3 3", plan: "M5 4h14v16H5zM9 2v4M15 2v4M5 10h14", radar: "M12 12L19 5M21 12a9 9 0 1 1-4-7.5M16 12a4 4 0 1 1-2-3.5",
    sym: "M4 20V4M4 20h16M8 15v-5M12 17V8M16 13V6", wl: "M12 4l2.5 5.2 5.5.8-4 4 1 5.6L12 17l-5 2.6 1-5.6-4-4 5.5-.8z", news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 1.7M7 9h7M7 13h7", shadow: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.500 6.500 0 0 1 3.500 5.500",
    strat: "M6 3v18M6 4h11l-2 4 2 4H6", league: "M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 2 5 4 5M16 6h4c0 3-2 5-4 5M12 13v4M8 20h8M10 17h4", lab: "M4 20V4M4 20h16M9 15a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3M14 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 16a1 1 0 1 0 0-2 1 1 0 0 0 0 2", odesk: "M4 7h16M4 12h10M4 17h7M15 17l2.500 2.500L21 15", stats: "M4 20h16M6 16l4-5 3 3 5-7", risk: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM12 9v4M12 16v.5", hist: "M4 12a8 8 0 1 0 3-6.200M4 4v4h4M12 8v4l3 2",
    rel: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8 12l3 3 5-6", watch: "M5 4l14 8-14 8z", journal: "M6 3h12v18H6zM10 3v18M13 8h3M13 12h3", alerts: "M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4", tax: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6", ctl: "M5 4v7M5 15v5M12 4v3M12 11v9M19 4v10M19 18v2M3 13h4M10 9h4M17 16h4", set: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M12 2v4M12 18v4M4.500 4.500l3 3M16.500 16.500l3 3M2 12h4M18 12h4M4.500 19.500l3-3M16.500 7.500l3-3",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5", back: "M15 5l-7 7 7 7", fwd: "M9 5l7 7-7 7", pop: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6", side: "M4 4h16v16H4zM9 4v16", wid: "M4 5h16v14H4zM12 12h8v7h-8z", moon: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z", co: "M4 21V5l8-2v18M12 9l8 2v10M7 8v.1M7 12v.1M7 16v.1M16 14v.1M16 17v.1M3 21h18", gloss: "M4 5a3 3 0 0 1 3-2h13v16H7a3 3 0 0 0-3 2zM8 8h8", pin: "M9 3h6l-1 7 4 4H6l4-4zM12 14v7", file: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6" };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P2[n] || P2.home}"/></svg>`;
  const MENU = [["Today", [["home", "Overview"], ["pos", "Holdings"], ["trades", "Trades"], ["plan", "Plan"], ["odesk", "Order desk"], ["watch", "Watch the bot"]]],
    ["Market", [["radar", "Market"], ["sym", "Charts"], ["wl", "My stocks"]]],
    ["My bot", [["strat", "Strategies"], ["stats", "Performance and risk"], ["rel", "Reliability"]]],
    ["Lab", [["labx", "The Lab"]]],
    ["You", [["tax", "Tax report"], ["set", "Settings"]]]];
  // pages that belong together share one place in the menu: their names stand side by side in the title
  const GROUPS = [[["radar", "Market map"], ["news", "News"]], [["wl", "My stocks"], ["alerts", "Price alerts"]], [["stats", "Performance"], ["risk", "Risk"]], [["labx", "The Lab"], ["x100", "The 100"], ["league", "League"]], [["set", "Settings"], ["ctl", "Bot controls"]]];
  const PARENT = Object.fromEntries(GROUPS.flatMap(g => g.map(([v]) => [v, g[0][0]]))), NAMES2 = { ...Object.fromEntries(MENU.flatMap(m => m[1])), ...Object.fromEntries(GROUPS.flat()) };
  const title = t => { const b = view.split(":")[0], g = GROUPS.find(q => q.some(([v]) => v === b)); return g ? `<h2 class="tt2">${g.map(([v, n]) => v === b ? `<span>${n}</span>` : `<button data-go="${v}">${n}</button>`).join("")}</h2>` : `<h2>${t}</h2>`; };
  // names of pages that moved to the Lab app or are gone: old links, messages and windows still open something useful
  const ALIAS = { shcmp: "x100", lab: "x100", hist: "stats", journal: "home", gloss: "home", co: "pos" }, alias = v => { const b = v.split(":")[0]; return v === "shadow" ? "x100" : b === "co" && v.includes(":") ? "sym:" + v.slice(3) : /^ex/.test(b) ? "labx" : ALIAS[b] || v; };
  const PAGES = {};                                  // pages.js fills this: {mount(el, arg), update(el, arg), phone: also show the phone app's page below}
  let cur = null, curKey = null, dayKey = null, charts = [], hid = false, ro = null;

  // ---------- charts ----------
  const tz = t => Math.floor(t / 1000) - new Date(t).getTimezoneOffset() * 60;      // the chart library shows UTC, so times are moved to the PC's own clock
  const mono = L => { const o = []; for (const p of L) { if (typeof p.time !== "string" && !isFinite(p.time)) continue; if (o.length && p.time <= o[o.length - 1].time) { if (p.time === o[o.length - 1].time) o[o.length - 1] = p; continue; } o.push(p); } return o; };
  function chart(box, opt = {}) {
    const c = LightweightCharts.createChart(box, { autoSize: true, layout: { attributionLogo: false, background: { color: "transparent" }, textColor: css("--dim"), fontFamily: '"Segoe UI",system-ui,sans-serif', fontSize: 11.5, panes: { separatorColor: css("--line"), separatorHoverColor: css("--hover") } },
      grid: { vertLines: { color: "transparent" }, horzLines: { color: css("--line") } }, rightPriceScale: { borderVisible: false }, timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 4 }, crosshair: { mode: 0 }, localization: { locale: "en-GB" },
      handleScroll: { mouseWheel: false, pressedMouseMove: true }, handleScale: { mouseWheel: false, pinch: true, axisPressedMouseMove: true }, ...opt });      // the wheel scrolls the page here; only the big chart of one stock zooms with it
    c.moved = false; box.addEventListener("pointermove", e => { if (e.buttons) c.moved = true; }); box.addEventListener("dblclick", () => { c.moved = false; c.timeScale().fitContent(); c.priceScale("right").applyOptions({ autoScale: true }); });
    charts.push(c); return c;
  }
  const dropCharts = () => { charts.forEach(c => { try { c.remove(); } catch (e) {} }); charts = []; };

  // ---------- drawing pages ----------
  function hist() {      // the same back button rules as the phone app
    if (view !== shownView) { if (shownView === null) history.replaceState({ view, depth }, ""); else if (!fromPop) { history.replaceState({ view: shownView, depth, y: scrollY }, ""); history.pushState({ view, depth: ++depth }, ""); } shownView = view; }
    fromPop = false; window.__view = view;
  }
  // changes only what is different. The box keeps its own click handler (morph clears it), and a tick follows its row, not its place
  const put = (box, html) => { const f = document.createElement(box.nodeName), h = box.onclick; for (const a of box.attributes) f.setAttribute(a.name, a.value); f.innerHTML = html; morph(box, f); box.onclick = h; box.querySelectorAll("input[type=checkbox]").forEach(x => { x.checked = x.hasAttribute("checked"); }); };
  // nothing is redrawn between pressing and releasing the mouse, or under the mouse on one of the phone app's charts
  let down = false, waiting = []; const PH = "#view #chartsvg:hover, #view #pcsvg:hover";
  const release = () => setTimeout(() => { down = false; waiting.splice(0).forEach(f => f()); }, 60);
  addEventListener("pointerdown", () => { down = true; }, true); ["pointerup", "pointercancel", "blur", "dragend"].forEach(n => addEventListener(n, release, true));
  const idle = () => down ? new Promise(r => waiting.push(r)) : Promise.resolve();
  const phoneRender = render; let timer = null, busyUntil = 0, full = true;
  function draw() {
    timer = null; if (alias(view) !== view) view = alias(view); hist();
    if (!cfg().token && view !== "set") { view = "set"; hist(); }
    const name = view.split(":")[0], arg = view.includes(":") ? view.slice(name.length + 1) : "", P = name === "shadow" && arg ? PAGES.one : PAGES[name], desk = document.getElementById("desk"), v = document.getElementById("view");
    if (dayKey !== shRef()) { dayKey = shRef(); curKey = null; }      // the exchange has opened: every "Tue 22 Dec" becomes "Today"
    if (curKey !== view && P && P === cur && P.stay) curKey = view; if (curKey !== view) { if (cur && cur.leave) cur.leave(); dropCharts(); desk.replaceChildren(); desk.onclick = null; cur = P || null; curKey = view; desk.className = P && P.fit ? "fit" : ""; if (P) try { P.mount(desk, arg); } catch (e) { fail(desk, e); } }
    frame();
    if (P && (data || P.nodata)) try { P.update(desk, arg); } catch (e) { fail(desk, e); }
    else if (P && !P.nodata && !desk.querySelector(".none.ld")) desk.appendChild(el("div", "none ld", "Loading your data…"));
    if (P && (data || P.nodata)) desk.querySelectorAll(".none.ld").forEach(x => x.remove());
    if (!full && document.querySelector(PH)) {} else if (!P) { const o = liveErr, o2 = err; liveErr = ""; err = ""; try { phoneRender(!full); } finally { liveErr = o; err = o2; } }
    else if (v.childNodes.length) { v.replaceChildren(); lastDrawn = null; }
    full = false; busyUntil = Date.now() + 120;
  }
  function fail(desk, e) { console.error(e); let x = desk.querySelector(".none.bad"); if (!x) { x = el("div", "none bad"); desk.prepend(x); } x.textContent = "This part could not be drawn (" + e.message + "). The other pages still work."; }
  render = function (gentle) {      // many small updates arrive together: they are drawn once
    if (gentle === true) { if (hid && !POP) return; if (!timer) timer = setTimeout(quiet, Math.max(40, busyUntil - Date.now())); return; }
    full = true; clearTimeout(timer); draw();
  };
  function quiet() { if (down) timer = setTimeout(quiet, 120); else draw(); }
  const go0 = go; go = function (v) { v = alias(v); if (v === view) { render(true); return; } go0(v); };

  // ---------- frame ----------
  function build() {
    document.body.append(el("div", "", `<div class="logo"><img src="icon-192.png" alt=""><b>Trading Bot</b></div><button class="ib" data-f="back" title="Back (Alt+←)">${ic("back")}</button><button class="ib" data-f="fwd" title="Forward (Alt+→)">${ic("fwd")}</button>
      <button class="find" data-f="find">${ic("search")}<span>Find a stock, page or strategy</span><kbd>Ctrl K</kbd></button><div class="tick"></div><button class="ib" data-f="pop" title="Open this page in its own window (Ctrl+O)">${ic("pop")}</button>${POP ? `<button class="ib" data-f="pin" title="Keep this window on top">${ic("pin")}</button>` : `<button class="ib" data-f="wid" title="Small window that stays on top (Ctrl+W)">${ic("wid")}</button><button class="ib" data-f="side" title="Keep the menu open (Ctrl+B)">${ic("side")}</button>`}<button class="ib" data-f="theme" title="Dark or light">${ic("moon")}</button>`));
    document.body.lastChild.id = "top";
    const s = el("div"); s.id = "side"; s.innerHTML = MENU.map(([h, L]) => `<h6>${h}</h6>` + L.map(([v, t]) => `<button data-nav="${v}" aria-label="${t}">${ic(v)}<b>${t}</b><span class="n" hidden></span></button>`).join("")).join(""); document.body.append(s);
    const f = el("div"); f.id = "stat"; f.innerHTML = `<span id="sl"></span><span id="sm"></span><span id="sn"></span><span id="sc"></span><span class="r" id="su"></span><button id="sk">Keyboard shortcuts</button>`; document.body.append(f);
    const m = document.getElementById("view"), e = el("div"); e.id = "dkerr"; const d = el("div"); d.id = "desk"; m.before(e, d);
    const o = el("div", "ov"); o.id = "ov"; document.body.append(o); const t = el("div"); t.id = "toast"; document.body.append(t); const tp = el("div", "tip"); tp.id = "tip"; document.body.append(tp);
    document.body.classList.toggle("wide", G("wide") === "1"); document.body.classList.toggle("pop", !!POP);
    const acts = { back: () => history.back(), fwd: () => history.forward(), find: () => palette(), pop: () => B.pop(view), wid: () => B.widget(undefined), pin: b => { b.classList.toggle("on"); B.ontop(b.classList.contains("on")); }, side: () => { S("wide", document.body.classList.toggle("wide") ? "1" : "0"); dispatchEvent(new Event("resize")); }, theme };
    document.getElementById("top").onclick = x => { const b = x.target.closest("[data-f]"); if (b) acts[b.dataset.f](b); };
    s.onclick = x => { const b = x.target.closest("[data-nav]"); if (b) nav(b.dataset.nav); };
    s.onauxclick = x => { const b = x.target.closest("[data-nav]"); if (b && x.button === 1) B.pop(target(b.dataset.nav)); };
    document.getElementById("sk").onclick = help; o.onmousedown = x => { if (x.target === o) shut(); };
    d.addEventListener("click", x => {      // everything that names a stock, trade, strategy or page opens it
      if (x.target.closest("[data-cp]")) return; if (x.target.closest("button,input,select,textarea,a,label") && !x.target.closest("[data-go],[data-star]")) return;
      const a = x.target.closest("[data-star]"); if (a) { const n = a.dataset.star, L = shStars(); LS.setItem("tb_sh_stars", (L.includes(n) ? L.filter(q => q !== n) : [...L, n]).join("|")); render(true); return; }
      const h = x.target.closest("[data-sym],[data-trade],[data-strat],[data-go]"); if (!h || !d.contains(h)) return;
      const D = h.dataset, to = D.sym ? "sym:" + D.sym : D.trade ? "trade:" + D.trade : D.strat ? "strategy:" + D.strat : D.go; if (x.ctrlKey) B.pop(to); else go(to); });
    d.addEventListener("mousemove", x => { const h = x.target.closest("[data-tip]"); tp.style.display = h ? "block" : "none"; if (h) tip(x, esc(h.dataset.tip).replace(/\|/g, "<br>")); }); d.addEventListener("mouseleave", () => tp.style.display = "none");
  }
  function tip(x, html) { const t = document.getElementById("tip"); if (html === null) { t.style.display = "none"; return; } t.innerHTML = html; t.style.display = "block"; const r = t.getBoundingClientRect(); t.style.left = Math.min(innerWidth - r.width - 8, x.clientX + 14) + "px"; t.style.top = (x.clientY + 18 + r.height > innerHeight ? x.clientY - r.height - 10 : x.clientY + 18) + "px"; }
  const target = v => v === "sym" ? "sym:" + (G("sym") || topSym()) : v;
  const topSym = () => { const p = data && (data.latest.positions || []).filter(x => x.kind === "stock").sort((a, b) => b.value - a.value)[0]; return p ? p.symbol : "SPY"; };
  const nav = v => { go(target(v)); };
  function theme() { LS.setItem("tb_theme", LS.getItem("tb_theme") === "light" ? "dark" : "light"); retheme(); }
  function retheme() { applyTheme(); B.theme(LS.getItem("tb_theme") === "light"); curKey = null; render(); }
  function toast(t) { const e = document.getElementById("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); }
  const dayMoney = () => { const a = data.latest.account || {}; return a.last_equity > 0 ? a.equity - a.last_equity - flowSum(nextDay(nyDate(Date.now()), -1)) : null; };
  const no = v => v === null || v === undefined || !isFinite(v), plus = (v, f = usd) => { if (no(v)) return "–"; if (Math.abs(v) < .005) v = 0; return (v > 0 ? "+" : "") + f(v).replace("-", "−"); }, pc = (v, d = 2) => { if (no(v)) return "–"; if (Math.abs(v) < .5 / 10 ** d) v = 0; return (v > 0 ? "+" : "") + v.toFixed(d).replace("-", "−") + "%"; };
  const bd = (v, f = pc) => { if (no(v)) return `<span class="dim">–</span>`; const t = f(v); return `<b class="${/[1-9]/.test(t) ? cls(v) : ""}">${t}</b>`; };
  const fresh = () => liveAt && Date.now() - liveAt < 60000;
  let upd = { state: "none" };
  function frame() {
    const T = document.getElementById("top"), q = s => document.getElementById(s); if (!T) return;
    const name = view.split(":")[0], on = name === "trade" ? "trades" : name === "strategy" ? "strat" : name === "shadow" ? "labx" : name === "why" ? "home" : name === "bots" ? "rel" : PARENT[name] || name;
    document.querySelectorAll("#side [data-nav]").forEach(b => { const o = b.dataset.nav === on; b.classList.toggle("on", o); if (o) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    const E = q("dkerr"), msg = [err, liveErr].filter(Boolean).join(" ").replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, "").replace("from the browser", "").replace(/ \./g, "."); document.body.classList.toggle("warned", !!msg && view !== "set"); E.style.display = msg && view !== "set" ? "block" : "none"; if (E.textContent !== msg) E.textContent = msg;
    if (POP) { document.title = "Trading Bot · " + (view.includes(":") ? view.split(":").slice(1).join(":") : NAMES2[name] || name); T.querySelector(".logo b").textContent = document.title.split(" · ")[1]; return; }
    if (!data) return;
    const a = data.latest.account, d = dayMoney(), sp = typeof spyDay === "number" ? spyDay : null, R = DK.runs && DK.runs();
    put(T.querySelector(".tick"), `${DK.tr ? DK.tr.badge() : ""}<span><span>Balance</span><b>${usd(a.equity)}</b></span><span><span>${sinceH()}</span>${bd(d, x => plus(x))}</span><span><span>S&P 500</span>${bd(sp)}</span>`);
    const ms = marketStatus(), late = data.bots.stocks && botLate(data.bots.stocks), nr = nextRunDate();
    put(q("sl"), `<i class="dot ${fresh() ? "g" : liveOn() ? "y" : ""}"></i>${fresh() ? "Prices " + liveTxt() : liveOn() ? "Connecting…" : "Report of " + ago(data.bots.stocks.updated)}`);
    put(q("sm"), `<i class="dot ${ms.open ? "g" : ""}"></i>${esc(ms.txt)}`);
    put(q("sn"), late ? `<i class="dot r"></i>The bot missed a run` : `Next run ${nr.toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}`);
    put(q("sc"), R ? `Days without an error: ${R.streak} of 20` : "");
    put(q("su"), upd.state === "ready" ? `<button id="upgo" style="color:var(--acc)">Restart to update to ${esc(upd.version)}</button>` : upd.state === "loading" ? `Downloading update ${upd.pct || 0}%` : `<button id="upck" title="Check for updates">Version ${esc(B.version)} · ${upd.state === "checking" ? "checking…" : upd.state === "error" ? "update check failed, try again" : upd.state === "newest" ? "up to date" : "check for updates"}</button>`);
    const g = q("upgo"); if (g) g.onclick = () => B.updateInstall(); const k = q("upck"); if (k) k.onclick = () => B.updateCheck();
    const bad = alerts().filter(x => x.bad).length, badge = (v, n, c) => { const b = document.querySelector(`#side [data-nav="${v}"] .n`); b.hidden = !n; b.textContent = n || ""; b.classList.toggle("bad", !!c); };
    badge("rel", bad, 1); badge("pos", (data.latest.positions || []).length); badge("wl", palerts().length);
  }

  // ---------- search ----------
  function shut() { const o = document.getElementById("ov"); o.classList.remove("on"); o.replaceChildren(); }
  function allSyms() { const m = {}; const add = (s, n) => { if (s && !m[s]) m[s] = n || ""; }; if (data) (data.latest.positions || []).forEach(p => add(p.symbol, "you own it")); wl().forEach(s => add(s, "my stocks")); ["SPY", "QQQ"].forEach(s => add(s, "fund")); if (RD && RD.map) RD.map.forEach(x => add(x[0])); if (PX) Object.keys(PX.px).forEach(s => add(s)); return m; }
  function palette(start = "") {
    loadRadar(); const o = document.getElementById("ov"), bx = el("div", "bx", `<input placeholder="Type a stock, page, strategy or action" aria-label="Search"><div class="ls"></div>`); o.replaceChildren(bx); o.classList.add("on");
    const i = bx.querySelector("input"), ls = bx.querySelector(".ls"), sy = allSyms(); let L = [], n = 0;
    const acts = [["Open the small window on top", () => B.widget(true), "wid"], ["Dark or light", theme, "moon"], ["Full screen", () => B.full(), "side"], ["Save a PDF report of today", () => DK.report(), "file"], ["Save my holdings as a table (CSV)", () => DK.csv(), "file"], ["Check for updates", () => B.updateCheck(), "rel"], ["Arrange the overview", () => { go("home"); DK.edit(true); }, "side"]];
    const list = q => { const u = q.trim().toUpperCase(), w = q.trim().toLowerCase(), out = [], hit = t => t.toLowerCase().includes(w);
      if (u) { const s = Object.keys(sy).filter(k => k.startsWith(u) || (COS[k] && (COS[k].legal_name || COS[k].name || "").toUpperCase().includes(u))).sort((a, b) => (b === u) - (a === u) || (sy[b] ? 1 : 0) - (sy[a] ? 1 : 0) || a.length - b.length).slice(0, 7); s.forEach(k => out.push([k, () => go("sym:" + k), "sym", COS[k] ? titleCase(COS[k].legal_name || COS[k].name) : sy[k] || "chart"])); }
      Object.entries(NAMES2).filter(([, t]) => !w || hit(t)).forEach(([v, t]) => out.push([t, () => nav(v), v, "page"]));
      if (w) { Object.entries(LIB).filter(([, x]) => hit(x.name)).slice(0, 5).forEach(([k, x]) => out.push([x.name, () => go("strategy:" + k), "strat", "strategy"])); if (data) Object.keys(allShadows()).filter(hit).slice(0, 7).forEach(k => out.push([k, () => go("shadow:" + k), "labx", "test account"])); }
      acts.filter(([t]) => !w || hit(t)).forEach(([t, f, c]) => out.push([t, f, c, "action"])); if (/^[A-Z.]{1,6}$/.test(u) && !sy[u]) out.push([u, () => go("sym:" + u), "sym", "open the chart of this symbol"]); return out.slice(0, 40); };
    const show = () => { ls.innerHTML = L.length ? L.map(([t, , c, h], k) => `<div class="it ${k === n ? "on" : ""}" data-k="${k}">${ic(c)}<span>${esc(t)}</span><span class="note">${esc(h || "")}</span></div>`).join("") : `<div class="none">Nothing found. Try a stock symbol such as NVDA.</div>`; const e = ls.querySelector(".on"); if (e) e.scrollIntoView({ block: "nearest" }); };
    const run = (k, pop) => { const x = L[k]; if (!x) return; shut(); if (pop && x[2] === "sym") B.pop("sym:" + x[0]); else x[1](); };
    i.oninput = () => { L = list(i.value); n = 0; show(); }; i.onkeydown = e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); n = (n + (e.key === "ArrowDown" ? 1 : -1) + L.length) % (L.length || 1); show(); } else if (e.key === "Enter") run(n, e.ctrlKey); else if (e.key === "Escape") shut(); };
    ls.onclick = e => { const h = e.target.closest("[data-k]"); if (h) run(+h.dataset.k, e.ctrlKey); }; i.value = start; i.oninput(); i.focus();
  }
  const KEYS = [["Ctrl K or /", "Find anything"], ["0", "The Lab"], ["1 … 9", "Overview, Holdings, Trades, Plan, Market map, Charts, Strategies, Performance, Risk"], ["Alt ← / Alt →", "Back and forward"], ["Ctrl O", "This page in its own window"], ["Ctrl W", "Small window on top, on or off"], ["Ctrl B", "Keep the menu open or closed"], ["Ctrl P", "PDF report"], ["Ctrl R", "Load the newest data"], ["F11", "Full screen"], ["Ctrl Alt T", "Show or hide the program, from anywhere in Windows"], ["Ctrl + click", "Open a stock or strategy in its own window"]];
  function help() { const o = document.getElementById("ov"); o.replaceChildren(el("div", "bx", `<div class="hd" style="padding:15px 18px 6px;font-weight:650;font-size:16px">Keyboard shortcuts</div><div class="ls" style="padding:4px 18px 16px">${KEYS.map(([k, t]) => `<div class="ln"><span style="white-space:nowrap">${k.split(" ").map(x => /^(or|\/|…|\+|click)$/.test(x) && k !== "Ctrl K or /" ? x : x === "or" ? x : `<kbd>${x}</kbd>`).join(" ")}</span><span>${t}</span></div>`).join("")}</div>`)); o.classList.add("on"); }
  addEventListener("keydown", e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).nodeName), c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (k === "escape") { shut(); if (DK.editing && DK.editing()) DK.edit(false); return; }
    if (c && k === "k") { e.preventDefault(); palette(); } else if (c && k === "o") { e.preventDefault(); B.pop(view); } else if (c && k === "w") { e.preventDefault(); if (POP) window.close(); else B.widget(undefined); } else if (c && k === "b" && !POP) { e.preventDefault(); document.querySelector('[data-f="side"]').click(); }
    else if (c && k === "p") { e.preventDefault(); DK.report(); } else if (c && k === "r" || k === "f5") { e.preventDefault(); slowAt = 0; load().then(live); toast("Loading the newest data"); } else if (k === "f11") { e.preventDefault(); B.full(); }
    else if (e.altKey && k === "arrowleft") history.back(); else if (e.altKey && k === "arrowright") history.forward();
    else if (!typing && !c && !e.altKey && !document.getElementById("ov").classList.contains("on")) { if (k === "/") { e.preventDefault(); palette(); } else if (/^[0-9]$/.test(k)) nav(["labx", "home", "pos", "trades", "plan", "radar", "sym", "strat", "stats", "risk"][+k]); }
  });
  addEventListener("mouseup", e => { if (e.button === 3 || e.button === 4) { e.preventDefault(); if (e.button === 3) history.back(); else history.forward(); } });
  alert = t => { const o = document.getElementById("ov"), b = el("div", "bx", `<div style="padding:20px 20px 16px;line-height:1.5;white-space:pre-wrap"></div><div style="padding:0 20px 18px;text-align:right"><button class="b pri">OK</button></div>`); b.style.width = "440px"; b.firstChild.textContent = t; o.replaceChildren(b); o.classList.add("on"); const k = b.querySelector("button"); k.onclick = shut; k.focus(); };

  const ask = (t, html, yes, red) => new Promise(done => { const o = document.getElementById("ov"), b = el("div", "bx", `<div style="padding:20px 22px 4px;font-size:17px;font-weight:650">${esc(t)}</div><div style="padding:6px 22px 18px;line-height:1.55;font-size:13.5px">${html}</div><div style="padding:0 22px 20px;display:flex;gap:9px;justify-content:flex-end">${yes ? `<button class="b" data-a="0">Cancel</button>` : ""}<button class="b ${red ? "red" : "pri"}" data-a="1">${esc(yes || "OK")}</button></div>`), end = v => { mo.disconnect(); shut(); done(v); }; b.style.width = "460px"; o.replaceChildren(b); o.classList.add("on"); const mo = new MutationObserver(() => { if (!b.isConnected) end(false); }); mo.observe(o, { childList: true }); b.onclick = e => { const q = e.target.closest("[data-a]"); if (q) end(q.dataset.a === "1"); }; b.querySelector("[data-a]").focus(); });
  window.alert = m => { ask("Please note", esc(String(m).replace(/\p{Extended_Pictographic}\uFE0F?\s*|✓\s*/gu, "").replace(/More → /g, "")).replace(/\n/g, "<br>")); };
  const wl = () => J("wl", ["SPY", "QQQ", "NVDA"]);
  // ---------- own windows: they get the numbers from the main window, so more windows do not mean more requests ----------
  const bc = new BroadcastChannel("tb");
  const pack = () => ({ data, lastLive, liveAt, liveErr, err, PX, COS, ALR, LASTRUN, RD, ID, vars, spyDay, ibars, wsOn, lastFills, liveFees, liveFlows });
  let sentHeavy = "", sentAt = 0;
  function share(force) { if (POP || !data) return; if (force) sentAt = 0; if (Date.now() - sentAt < 900) return; sentAt = Date.now(); const h = [heavyKey, !!PX, Object.keys(COS).length, !!RD, ID && ID.updated].join(), full = force || h !== sentHeavy; sentHeavy = h; bc.postMessage(full ? { t: "all", x: pack() } : { t: "live", x: { latest: data.latest, history: data.history.slice(-1), peak: data.peak, liveAt, liveErr, wsOn, spyDay } }); }
  bc.onmessage = ({ data: m }) => {
    if (!POP) { if (m.t === "want") share(true); return; }
    const x = m.x; if (m.t === "all") { data = x.data; lastLive = x.lastLive; PX = x.PX; COS = x.COS; ALR = x.ALR; LASTRUN = x.LASTRUN; RD = x.RD || RD; ID = x.ID || ID; vars = x.vars; ibars = x.ibars; lastFills = x.lastFills; liveFees = x.liveFees; liveFlows = x.liveFlows; err = x.err; if (RD) rdKey = heavyKey; }
    else if (m.t === "live" && data) { data.latest = x.latest; data.history = data.history.filter(h => !h[2]).concat(x.history); data.peak = x.peak; } else if (m.t === "live") { bc.postMessage({ t: "want" }); return; }
    if (x) { liveAt = x.liveAt; liveErr = x.liveErr; wsOn = x.wsOn; spyDay = x.spyDay; } render(true);
  };

  // ---------- the program ----------
  let lastSlow = 0, tk = 0, runSeen = null;
  function pushTray() {
    if (!data) return; const a = data.latest.account, d = dayMoney(), prevE = d === null ? null : a.equity - d, ps = (data.latest.positions || []).filter(p => p.kind === "stock"), mv = ps.slice().sort((x, y) => Math.abs(y.stock_today_pct ?? y.today_pct ?? 0) - Math.abs(x.stock_today_pct ?? x.today_pct ?? 0)).slice(0, 3).map(p => [p.symbol, p.stock_today_pct ?? p.today_pct ?? 0]);
    const t = nextRunDate() - Date.now(), day = d === null ? "–" : `${plus(d)} (${pc(prevE ? d / prevE * 100 : 0)})`;
    B.push({ eq: usd(a.equity), day, up: d || 0, movers: mv, live: fresh() ? "● " + liveTxt() : "Report of " + ago(data.latest.updated), next: runNow() && !WR.waiting ? "The bot is trading now" : t < 36e5 ? `The bot trades in ${Math.max(1, Math.ceil(t / 6e4))} min` : "Next run " + nextRunDate().toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" }), title: `Trading Bot · ${usd(a.equity)} · ${day}` });
  }
  function watchRun() {      // one message when the bot has finished, also from the tray
    if (!LASTRUN || LS.getItem("tb_notif") !== "1") return; const k = LASTRUN.at; if (runSeen === null) runSeen = G("runseen"); if (!k || k === runSeen) return; const first = !runSeen; runSeen = k; S("runseen", k); if (first || LASTRUN.dry_run) return;
    if (LASTRUN.code === 0) { const n = trades().filter(f => nyDate(f.time) === LASTRUN.date).length; B.notify("The bot has finished today's run", n ? `${n} order${n > 1 ? "s" : ""} done. Balance ${usd(data.latest.account.equity)}.` : `Nothing to buy or sell today. Balance ${usd(data.latest.account.equity)}.`, "trades"); }
    else B.notify("The bot's run had an error", LASTRUN.reason || "Open Reliability for details.", "rel");
  }
  function start() {
    build(); if (LS.getItem("tb_notif") === null) LS.setItem("tb_notif", "1");
    const live0 = live, load0 = load, stream0 = stream;
    if (POP) { live = async () => { if (onShadow()) loadShadowPx(); }; load = async () => { bc.postMessage({ t: "want" }); }; stream = () => {}; stopStream(); cacheData = () => {}; notifyNew = () => {}; checkLocalAlerts = () => {}; view = POP; bc.postMessage({ t: "want" }); }
    else { live = async () => { if (hid && Date.now() - lastSlow < 30000) return; lastSlow = Date.now(); return live0(); }; stream = () => { if (hid) stopStream(); else stream0(); };      // in the tray: every 30 s, and the phone gets the second-by-second prices
      if (cfg().token && !data && fromCache()) err = ""; }
    B.on("hidden", h => { hid = h; if (h) stopStream(); else { slowAt = 0; load().then(live); render(); } });
    B.on("go", v => go(v)); B.on("wake", () => load().then(live)); B.on("update", u => { upd = u; render(true); }); B.updateState().then(u => { upd = u; });
    B.on("store", k => { if (k === "tb_theme") retheme(); else if (/^tb_(token|akid|asec|repo|mode)$/.test(k) && POP) bc.postMessage({ t: "want" }); });
    applyTheme(); B.theme(LS.getItem("tb_theme") === "light"); render();
    setInterval(() => { if (!data) return; if (tickAt !== tk) { tk = tickAt; render(true); } if (!POP) { pushTray(); watchRun(); share(); } }, 1000);
    setInterval(() => { if (data && !hid) { loadSpyDay(); frame(); } }, 15000);
    if (B.note0 && !POP) alert(B.note0);
  }
  window.DKX = { shadows: () => /^(home|shadow|shcmp|league|lab|strat)/.test(view), radar: () => view === "radar", second: () => view === "labx" && shLive() };
  return { ask, B, POP, G, S, J, SJ, el, css, ic, PAGES, chart, tz, mono, put, idle, tip, toast, plus, pc, bd, fresh, dayMoney, wl, start, palette, shut, theme, retheme, nav, topSym, NAMES2, dropCharts, allSyms, title, alias, redraw: () => { curKey = null; render(); } };
})();
