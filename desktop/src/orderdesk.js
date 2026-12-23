// ORDER DESK: the bot as an always-on program on the owner's PC: what it will order next, how today's orders were filled, and what they really cost.
// It only reads two files of the private repository: desk.json on the side branch desk-live (written by the PC, bot/desk) and state/costs.json (bot/live/cost.py). The same file in both apps.
(() => {
  const { ic, PAGES, put } = DK, PH = !!DK.phone, F = { desk: ["desk.json", "desk-live"], cost: ["state/costs.json"] }, D = {}, at = {}, busy = {}, miss = {}; let ver = 0;
  const now = () => Date.now() / 1000, no = v => v === null || v === undefined || v === "" || !isFinite(v), mi = t => String(t).replace("-", "−");
  const P = (v, d = 2) => no(v) ? "–" : mi((+v).toFixed(d)) + "%", $c = v => no(v) ? "–" : (v < 0 ? "−" : "") + "$" + Math.abs(+v).toFixed(2), n0 = v => Math.round(+v).toLocaleString("en-US"), few = (n, w) => `${n0(n)} ${w}${+n === 1 ? "" : "s"}`;
  const hm = t => new Date(t * 1000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), hms = t => new Date(t * 1000).toLocaleTimeString("en-GB"), dayT = t => new Date(t * 1000).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }), dn = d => new Date(d + "T12:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const ago = s => s < 90 ? "a moment ago" : s < 5400 ? `${Math.round(s / 60)} minutes ago` : s < 172800 ? `${Math.round(s / 3600)} hours ago` : `${Math.round(s / 86400)} days ago`;
  const left = s => s < 60 ? `${Math.max(0, Math.floor(s))} s` : s < 3600 ? `${Math.floor(s / 60)} min ${Math.floor(s % 60)} s` : s < 172800 ? `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min` : few(Math.floor(s / 86400), "day");
  async function need(k, every) {
    if (busy[k] || !cfg().token || at[k] && Date.now() - at[k] < every * 1000) return; busy[k] = 1;
    try { const v = await getFile(...F[k]); miss[k] = v ? 0 : 1; if (v) D[k] = v; ver++; } catch (e) { miss[k] = D[k] ? 0 : 2; }
    at[k] = Date.now(); busy[k] = 0; if (/^(odesk|home|rel|auto|plan)$/.test(view)) render(true);
  }
  const box = (h, body, cl = "w12", more = "") => `<section class="rsc ${cl}"><header><h3>${h}</h3>${more ? `<span class="dim">${more}</span>` : ""}</header>${body}</section>`, rr = L => L.filter(Boolean).map(([a, b]) => `<div class="rr"><span>${a}</span><span>${b}</span></div>`).join(""), mm = L => `<div class="mm0${L.filter(Boolean).length === 4 ? " q4" : ""}">${L.filter(Boolean).map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join("")}</div>`, p = t => `<p class="rsn">${t}</p>`;
  const quiet = () => !D.desk || now() - D.desk.t > 1200, near = () => D.desk && Math.abs(D.desk.next.send - now()) < 3600;

  // one sentence that says how things are
  function lead() {
    const d = D.desk; if (!d && miss.desk === 2) return ["Not loaded yet", "The state of the bot could not be read. It tries again by itself."]; if (!d) return ["The bot trades from GitHub", "Once a day at 16:40. The always-on bot on your PC has not reported yet; as soon as it is connected, its prepared orders and fills appear here."];
    if (quiet()) return ["Your PC does not answer", `Last sign ${ago(now() - d.t)}. If it stays off, GitHub trades at 16:41 as the backup, so no day is lost.`];
    if (!d.keys) return ["The PC is not connected yet", "Open the shortcut “Connect the trading bot” on its desktop."];
    const j = d.job, pr = d.mode === "practice";
    if (d.mode === "off") return ["The bot on the PC is switched off", "GitHub trades at 16:40."];
    if (j && j.name === "trade" && now() >= d.next.prepare && now() < d.next.send) return ["Getting ready for 16:40", "Fresh prices of all stocks, then the last decision."];
    if (j && j.name === "trade") return [pr ? "Practising right now" : "Trading right now", "Every order has a price limit. What finds no fair price waits and tries again."];
    const v = d.preview, sure = v && v.day === d.next.day && v.code === 0 && !(v.checks || []).some(c => !c.ok);
    return [sure ? "Ready" : v ? "Prepared, with a remark" : "Preparing the next day", pr ? "Practice days: it does everything, but sends no order. GitHub still trades." : "It trades your paper account. GitHub is the backup if this PC is off."];
  }
  const side = s => s === "buy" ? "Buy" : "Sell";
  const planned = v => v.orders.length ? v.orders.map(o => `<div class="rl" data-go="sym:${esc(o.sym)}"><div style="min-width:0"><div class="rn0">${side(o.side)} ${esc(o.sym)}</div><p class="two2">${esc(o.why || "")}</p></div><div class="e0"><b>$${n0(o.usd)}</b><small>about</small></div></div>`).join("") : p("Nothing to change. The strategies keep what they have.");
  const filled = o => { const q = +o.qty, f = +o.filled, ok = f > 0 && f >= q - 1e-6, s = +o.fair && f ? (o.side === "buy" ? 1 : -1) * (o.price / o.fair - 1) * 100 : null;
    return `<div class="rl" data-go="sym:${esc(o.sym)}"><div style="min-width:0"><div class="rn0">${side(o.side)} ${esc(o.sym)}</div><p class="two2">${f ? `${$c(o.price)} each, after ${+o.seconds < 1.5 ? "1 second" : Math.round(o.seconds) + " seconds"}${+o.tries > 1 ? `, ${o.tries} tries` : ""}${ok ? "" : `. Only ${Math.round(f / q * 100)}% was filled`}` : `Not filled${o.why ? ": " + esc(o.why) : ""}`}</p></div><div class="e0"><b>${f ? $c(o.usd) : "–"}</b><small>${s === null ? "" : Math.abs(s) < .005 ? "exactly fair" : `${P(Math.abs(s))} ${s > 0 ? "above" : "better than"} fair`.replace("above", o.side === "buy" ? "above" : "below")}</small></div></div>`; };
  const today = t => { const L = t.orders || [], f = L.filter(o => +o.filled > 0), first = Math.min(...L.map(o => +o.sent || 9e12)); return `${L.length ? mm([["orders filled", `${f.length} of ${L.length}`], first < 9e11 ? ["first order left", hms(first)] : null, f.length ? ["until the last fill", left(Math.max(...f.map(o => +o.seconds)))] : null]) + `<div style="margin-top:14px">${L.map(filled).join("")}</div>` : p("No order was needed.")}${(t.alerts || []).slice(0, 3).map(a => `<p class="rsn" style="margin-top:10px">${esc(a)}</p>`).join("")}`; };
  function costs(c) {
    const a = c.all; if (!a.orders) return p("The first figures come after the next orders.");
    const mo = Object.entries(c.months).slice(-6).reverse(), per = v => P(a.usd ? v / a.usd * 100 : null, 3);
    return `${mm([["for every $100 traded", $c(a.real_pct)], ["in all", $c(a.real_usd)], ["traded", "$" + n0(a.usd)], ["filled completely", `${c.full} of ${c.asked}`]])}
      <div style="margin-top:14px">${rr([["Price paid against the fair price", `${$c(a.slip_usd)} <span class="dim">${per(a.slip_usd)}</span>`], ["Fees of the authorities (paper leaves them out)", `${$c(a.fees_usd)} <span class="dim">${per(a.fees_usd)}</span>`], ["Paper fills that were too good", `${$c(a.soft_usd)} <span class="dim">${per(a.soft_usd)}</span>`], no(a.open_pct) ? null : ["Against the opening price, which the past tests use", P(a.open_pct, 2)]])}</div>
      ${mo.length > 1 ? `<div style="margin-top:14px">${rr(mo.map(([m, x]) => [new Date(m + "-15").toLocaleDateString("en-GB", { month: "long", year: "numeric" }), `${P(x.real_pct, 2)} <span class="dim">${few(x.orders, "order")}</span>`]))}</div>` : ""}`;
  }
  const dear = c => c.worst.filter(x => +x.slip_pct > 0).slice(0, 5).map(x => `<div class="rl" data-go="sym:${esc(x.sym)}"><div style="min-width:0"><div class="rn0">${side(x.side)} ${esc(x.sym)}</div><p class="two2">${dn(x.date)}, $${n0(x.usd)}</p></div><div class="e0"><b>${P(x.slip_pct)}</b><small>${$c(x.slip_usd)}</small></div></div>`).join("");
  const CK = { records: "Records on GitHub", clock: "Clock", account: "Account", orders: "Alpaca takes orders", prices: "Prices" };
  const checks = v => rr((v.checks || []).map(c => [CK[c.k] || esc(c.k), `${c.ok ? "" : "<b>Problem: </b>"}${esc(c.text)}`]));
  const practice = L => { const same = L.filter(x => x.same).length, b = L.filter(x => !no(x.better)), n = b.reduce((s, x) => s + x.better, 0) / (b.length || 1); return `${mm([["practice days", L.length], ["same orders as GitHub", `${same} of ${L.length}`], b.length ? ["price against GitHub", `${P(Math.abs(n))} ${n >= 0 ? "better" : "worse"}`] : null])}<div style="margin-top:14px">${rr(L.slice(-8).reverse().map(x => [dn(x.day), `${few(x.orders, "order")}${x.same ? "" : ", not the same as GitHub"}${no(x.better) ? "" : `, ${P(Math.abs(x.better))} ${x.better >= 0 ? "better" : "worse"}`}`]))}</div>`; };
  const diary = d => d.log.slice().reverse().slice(0, 12).map(([t, x]) => `<div class="fd k0" style="grid-template-columns:96px minmax(0,1fr)"><time>${new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${hm(t)}</time><span>${esc(x)}</span></div>`).join("");
  const tick = b => { const e = b.querySelector("[data-cd]"), d = D.desk; if (e && d) { const s = d.next.send - now(); e.textContent = s > 0 ? left(s) : "now"; } };
  function html() {
    const d = D.desk, c = D.cost, [t, s] = lead(), v = d && d.preview, dt = d && d.today;
    return `<div class="od0"><div><h4>${t}</h4>${p(s)}</div>${d && !quiet() && d.mode !== "off" ? `<div class="od1"><b data-cd></b><span>until the orders of ${dayT(d.next.send)}, ${hm(d.next.send)}</span></div>` : ""}</div>
      <div class="rsg">${v ? box(`Orders for ${dn(v.day)}`, planned(v) + `<p class="rsn" style="margin-top:12px">Worked out ${ago(now() - v.t)} from ${n0(v.symbols)} stocks. The last decision is made at 16:39 with the prices of that minute, so amounts still move a little.</p>`, "w6") : ""}${dt ? box(d.mode === "practice" ? "Today's practice" : "Today's orders", today(dt), "w6", d.mode === "practice" ? "no order was sent" : "") : ""}
      ${c ? box("What trading really costs", costs(c), "w6") : miss.cost === 1 ? box("What trading really costs", p("After each trading day the price of every order is compared with the whole market at that second. The first figures come with the next orders."), "w6") : ""}${c && dear(c) ? box("The dearest orders", dear(c), "w6") : ""}
      ${d && d.practice && d.practice.length ? box("Practice days beside GitHub", practice(d.practice), "w6") : ""}${v && (v.checks || []).length ? box("Checked before trading", checks(v), "w6", ago(now() - v.t)) : ""}${d && d.log.length ? box("Diary of the PC", diary(d), "w6") : ""}</div>`;
  }
  DK.desk = { need, D };      // the overview and the checklist read the same two files
  PAGES.odesk = { mine: 1, nodata: 1, sec: 1,
    mount(r) { r.innerHTML = `<div class="rs">${PH ? "" : `<div class="rsh"><h2>Order desk</h2></div>`}<div class="r-b"></div></div>`; this.k = null; },
    update(r) { need("desk", near() ? 15 : 60); need("cost", 600); const b = r.querySelector(".r-b"); if (!D.desk && !miss.desk) { put(b, `<div class="none ld">Loading…</div>`); return; } const k = ver + "|" + quiet() + Math.floor(now() / 60) + b.clientWidth + document.body.className; if (k !== this.k) { put(b, html()); this.k = k; } tick(b); }, leave() {} };
  setInterval(() => { const b = view === "odesk" && document.querySelector(".rs .r-b"); if (!b || document.visibilityState === "hidden") return; tick(b); need("desk", near() ? 15 : 60); }, 1000);
})();
