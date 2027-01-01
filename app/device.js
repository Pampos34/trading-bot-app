// What belongs to this phone or this PC: settings, the connection, Bot 2.0's switch, the lock, messages, the widget and the small window.
// The keys of the real account are locked here with the PC's public key (two.json, "lock"). Only that PC can open them, and this device never keeps them.
(() => {
  "use strict";
  const TB = window.TB || null, PC = window.DKB || null, here = PC ? "PC" : "phone", LS = window.DKS || localStorage, $ = s => document.querySelector(s), get = k => { try { return LS.getItem(k) || ""; } catch (e) { return ""; } };
  // names of pages from older messages, shortcuts and the installed phone app
  const OLD = { home: "money", watch: "live", why: "orders", set: "settings", pos: "stocks", trades: "orders", plan: "live", alerts: "live", strat: "strategies", two: "bot2" };
  let A = null, T2 = null, err = "", busy = false, sent = 0, want = null, wantT = 0, upd = null, auto = null, lastCfg = "";
  const state = () => { try { return TB ? JSON.parse(TB.state()) : {}; } catch (e) { return {}; } };
  const alive = () => T2 && Date.now() / 1000 - T2.t < (T2.state === "closed" || T2.state === "off" ? 700 : 240);
  const NAME = { off: "Switched off", paper: "Paper account", live: "Real money" }, STATE = { off: "Switched off", starting: "Starting", preparing: "Preparing the day", waiting: "Waiting for the opening", watching: "Watching", trading: "Trading", paused: "Buying is paused", closed: "The exchange is closed", trouble: "Something is not well" };
  const ago = t => { const s = Math.max(0, Math.round(Date.now() / 1000 - t)); return s < 60 ? s + " seconds ago" : s < 3600 ? Math.round(s / 60) + " minutes ago" : s < 172800 ? Math.round(s / 3600) + " hours ago" : Math.round(s / 86400) + " days ago"; };
  const field = (id, t, saved, h) => `<label style="display:block;margin-top:14px"><span class="s dim">${t}</span><input class="in" style="margin:4px 0 0" id="${id}" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${saved ? "saved" : ""}"></label>${h ? `<p class="s dim" style="margin-top:4px">${h}</p>` : ""}`;
  const row = (t, sub, d, right) => `<button class="row two" ${d} style="align-items:center;min-height:56px"><span>${t}<br><span class="s dim">${sub}</span></span><span class="nw b">${right}</span></button>`, onoff = v => `<span class="${v ? "up" : "dim"}">${v ? "On" : "Off"}</span>`;

  // ---------- a question with two answers ----------
  function ask(title, text, yes, red) {
    return new Promise(done => { const e = document.createElement("dialog"); e.className = "ask"; e.innerHTML = `<h2>${title}</h2><p class="dim">${text}</p><div><button class="btn" value="0">Cancel</button><button class="btn ${red ? "red" : ""}" value="1">${yes}</button></div>`; document.body.append(e); const end = v => { e.remove(); done(v); }; e.addEventListener("cancel", () => end(false)); e.addEventListener("click", x => { const b = x.target.closest("button"); if (b) end(b.value === "1"); }); e.showModal(); });
  }

  // ---------- Bot 2.0: what it trades, and the keys of the real account ----------
  async function lockFor(pub, o) {
    const raw = Uint8Array.from(atob(pub), c => c.charCodeAt(0)), key = await crypto.subtle.importKey("spki", raw, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
    return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, key, new TextEncoder().encode(JSON.stringify(o))))));
  }
  async function look() {
    if (busy || !A || A.page !== "bot2" || !get("tb_token") || document.hidden) return; busy = true;
    try { T2 = await LOAD.two(); err = T2 ? "" : "Bot 2.0 has not reported yet."; if (sent && T2 && T2.keys && T2.keys.t * 1000 > sent - 60000) { sent = 0; LOAD.delVar("BOT2_KEYS"); } if (want && T2 && (T2.want === want || Date.now() - wantT > 90000)) want = null; } catch (e) { err = /fetch/i.test(e.message) ? "No internet connection" : e.message; }
    busy = false; paint();
  }
  function paint() {      // only the parts around the two fields, so nothing he types is lost
    if (!$("#t2a")) return; const esc = A.ui.esc, on = alive(), m = want || (T2 ? T2.want || T2.mode : "off"), k = T2 && T2.keys;
    $("#t2a").innerHTML = !T2 ? `<h1 class="t">Bot 2.0</h1><p class="dim" style="margin-top:8px">${esc(err || (get("tb_token") ? "Asking the PC" : "First save the GitHub key in Settings."))}</p>` : `<h1 class="t">${on ? esc(STATE[T2.state] || T2.state) : "No sign of life"}</h1><p class="dim" style="margin-top:8px">${on ? NAME[T2.mode] + ". " : ""}Last sign ${ago(T2.t)}.${T2.why ? " " + esc(T2.why) + "." : ""}${T2.trouble ? " " + esc(T2.trouble) + "." : ""}${err ? " " + esc(err) + "." : ""}</p>`;
    $("#t2m").innerHTML = T2 ? A.ui.seg("bot2", [["off", "Off"], ["paper", "Paper"], ["live", "Real money"]], m) + `<p class="s dim" style="margin-top:10px">${want ? "Sent. The PC takes it over within seconds." : "Only one bot may trade your real account. When Bot 2.0 takes it over, the old bot can no longer trade."}</p>` : '<p class="dim">You can choose as soon as the PC has reported.</p>';
    $("#t2k").innerHTML = k ? `<p class="s ${k.ok ? "up" : "dn"}" style="margin-top:12px">${esc(k.text)}, ${ago(k.t)}</p>` : sent ? '<p class="s dim" style="margin-top:12px">Sent, waiting for the PC.</p>' : ""; $("#t2b").disabled = !(T2 && T2.lock && on); A.sea();
  }
  async function choose(k) {
    const say = A.ui.say; if (!T2 || k === (want || T2.want || T2.mode)) return; if (k === "live" && !T2.has_live_keys) return say("Send the keys of the real account first");
    const text = { live: "Bot 2.0 then trades your real account by itself. The stocks of the old strategies are sold and the money is divided among the six strategies.", paper: "Bot 2.0 then trades your paper account. Real money is not touched.", off: "Bot 2.0 stops. It cancels its open orders and keeps the stocks. Nobody sells them until you switch it on again." }[k];
    if (!await ask({ live: "Trade with real money?", paper: "Trade the paper account?", off: "Switch Bot 2.0 off?" }[k], text, { live: "Yes, real money", paper: "Yes, paper", off: "Switch off" }[k], k !== "paper")) return;
    try { await LOAD.setVar("BOT2_MODE", k); want = k; wantT = Date.now(); say("Sent to the PC"); } catch (e) { say("Not sent: " + e.message); } paint();
  }
  async function sendKeys() {
    const say = A.ui.say, id = $("#t2i").value.replace(/\s/g, ""), secret = $("#t2x").value.replace(/\s/g, "");
    if (id.startsWith("PK")) return say("That is a paper key. The real one starts with AK"); if (!/^AK[A-Z0-9]{10,}$/.test(id)) return say("The Key ID starts with AK"); if (secret.length < 30) return say("The secret is missing or cut off"); $("#t2b").disabled = true;
    try { await LOAD.setVar("BOT2_KEYS", await lockFor(T2.lock, { id, secret })); sent = Date.now(); T2.keys = null; $("#t2i").value = $("#t2x").value = ""; say("Locked and sent"); } catch (e) { say("Not sent: " + e.message); } paint();
  }

  // ---------- pages ----------
  let drawn = ""; const now = () => JSON.stringify([state(), upd, auto, get("dk_widget")]), typing = () => ["k1", "k2", "k3", "k4"].some(i => { const f = $("#" + i); return f && (f.value || document.activeElement === f); });      // his typing is never wiped
  const fresh = () => { if (A.page === "settings" && now() !== drawn && !typing()) A.draw(); };
  const pages = {
    settings: () => { drawn = now(); const hd = A.ui.hd, c = LOAD.cfg(), s = state(), two = A.R && !A.R.daily && !A.R.example ? NAME[A.R.mode] || "" : "Off";
      const old = TB && +String(s.version || "").split(".")[1] < 19;      // the bigger widget, the messages and the warning of a silent bot came with this version of the Android app
      const mine = TB ? `<section>${hd("This phone")}${old ? `<p class="card">The new Android app is waiting in your Telegram: tap its file, then Update. It brings the bigger widget, the messages of Bot 2.0 and a warning when the bot goes silent.</p>` : ""}${TB.tv ? row("Show on TV", window.TV_ON ? "The TV follows the page you open here" : "Turn on your TV, then choose it in the list", 'data-dev="tv"', window.TV_ON ? "Stop" : "Connect") : ""}${row("Messages", "After every trade, when a stock is within 10% of its sale, and when the bot goes silent", 'data-dev="notif"', onoff(s.notif))}${s.notif ? row("Try a message", "Shows one now", 'data-dev="test"', "Send") : ""}${row("Widget", s.widget ? "It is on your home screen" : "Your money, today and the next sale on the home screen", 'data-dev="widget"', s.widget ? "Add one more" : "Add")}${row("Lock", "Fingerprint or the phone's code when the app opens", 'data-dev="lock"', onoff(s.lock))}<p class="s dim" style="margin-top:10px">App ${A.ui.esc(s.version || "")}</p></section>`
        : PC ? `<section>${hd("This PC")}${row("Small window", "Your money, always on top", 'data-dev="small"', onoff(get("dk_widget") === "1"))}${row("Start with Windows", "Opens next to the clock", 'data-dev="auto"', onoff(auto))}${row("Andromeda", "Opens the Lab in its own program", 'data-dev="lab"', "Open")}${row("Version " + A.ui.esc(PC.version), upd ? A.ui.esc({ loading: `Downloading ${upd.version}, ${upd.pct || 0}%`, ready: `${upd.version} is ready`, newest: "This is the newest one", checking: "Looking", error: "Could not look for a new one" }[upd.state] || "Updates install themselves") : "Updates install themselves", 'data-dev="update"', upd && upd.state === "ready" ? "Restart" : "Look now")}</section>` : "";
      return ["Settings", `<div class="head"><h1 class="t">Settings</h1></div><i data-hz></i><section>${row("Bot 2.0", "Off, paper or real money, and the keys of the real account", 'data-go="bot2"', two)}</section>${mine}<section>${hd("Connection", c.token ? "saved" : "needed once")}${field("k1", "GitHub key", c.token, "Reads the bot's records. It can't change anything.")}${field("k4", "GitHub key for the buttons", c.ctok, "Sends Sell and Pause to the bot.")}${field("k2", "Alpaca paper key", c.id, "Only for live prices. It can't touch your money.")}${field("k3", "Alpaca paper secret", c.sec)}<button class="btn" data-dev="save" style="margin-top:16px">Save on this ${here}</button></section>`, "money"]; },
    bot2: () => { setTimeout(() => { paint(); look(); }); return ["Bot 2.0", `<div class="head" id="t2a"></div><i data-hz></i><section>${A.ui.hd("What it trades")}<div id="t2m"></div></section><section>${A.ui.hd("Keys of the real account")}<p class="dim">Copy them from Alpaca: real account, API Keys. They are locked here so that only your test PC can open them. This ${here} doesn't keep them.</p>${field("t2i", "Key ID, starts with AK")}${field("t2x", "Secret")}<button class="btn" id="t2b" data-dev="keys" style="margin-top:16px" disabled>Lock and send to the test PC</button><div id="t2k"></div></section>`, "settings"]; },
  };
  const act = {
    save() { let n = 0; const paper = $("#k2").value.trim(); if (paper && !paper.startsWith("PK")) return A.ui.say("Only the paper key belongs here. It starts with PK"); for (const [i, k] of [["k1", "tb_token"], ["k4", "tb_ctok"], ["k2", "tb_akid"], ["k3", "tb_asec"]]) { const v = $("#" + i).value.trim(); if (!v) continue; try { LS.setItem(k, v); n++; } catch (e) { return A.ui.say("This " + here + " could not save the keys"); } } LOAD.again(); config(); A.ui.say(n ? "Saved. Reading the records." : "Nothing new to save."); if (n) A.go("money"); },
    keys: sendKeys, notif: () => TB.notifications(!state().notif), test: () => TB.test(), widget: () => TB.addWidget(), tv: () => TB.tv(!window.TV_ON), lock: () => TB.lock(!state().lock),
    small() { PC.widget(get("dk_widget") !== "1"); setTimeout(A.draw, 400); }, async auto() { auto = await PC.autostart(!auto); A.draw(); }, lab: () => PC.lab(), update: () => upd && upd.state === "ready" ? PC.updateInstall() : PC.updateCheck(),
  };
  const config = () => { if (!TB) return; const c = LOAD.cfg(), t = JSON.stringify({ token: c.token, repo: c.repo, mode: "paper", akid: c.id, asec: c.sec }); if (t === lastCfg) return; lastCfg = t; try { TB.config(t); } catch (e) {} };

  // the tray, the title and the small window of the Windows program
  let pushed = "";
  function seen() {
    if (!PC || !A || !A.R || !A.V) return; const V = A.V, { usd, pc } = A.ui, d = V.day, n = [...V.stocks].filter(p => p.togo !== null).sort((a, b) => a.togo - b.togo)[0], eq = usd(V.total), day = d && d.usd !== null ? `${usd(d.usd, 1)} ${pc(d.pct)}` : "";
    const o = { eq, day, up: d && d.usd || 0, live: A.R.example ? "Example" : A.R.mode === "live" ? "Real money" : "Practice", next: n ? n.togo ? `Next sale: ${n.symbol}, ${pc(n.togo, 1, 0)} away` : `Selling ${n.symbol}` : "", movers: [...V.stocks].filter(p => p.dayPct !== null).sort((a, b) => Math.abs(b.dayPct) - Math.abs(a.dayPct)).slice(0, 3).map(p => [p.symbol, p.dayPct]), title: `${eq} ${day}` }, t = JSON.stringify(o); if (t !== pushed) { pushed = t; PC.push(o); }
  }

  window.DEVICE = app => {
    A = app; Object.assign(A.PAGES, pages); window.go = A.go; window.render = A.draw; config();
    document.addEventListener("click", e => { const b = e.target.closest("[data-dev]"); if (b && !b.disabled) act[b.dataset.dev](); });
    if (document.documentElement.classList.contains("tv")) window.tvGo = p => A.go(p || "money");
    else if (TB && TB.tv) { let was = ""; setInterval(() => { const p = location.hash.slice(1) || "money"; if (p !== was) { was = p; TB.tvShow(p); } }, 700); window.tvState = s => { window.TV_ON = s === "on"; A.ui.say({ on: "Helios is on your TV. It follows the page you open here", off: "The TV is off again", none: "Open Smart View in the quick settings of the phone" }[s]); drawn = ""; fresh(); }; }
    setInterval(look, 4000); setInterval(() => { if (!document.hidden) fresh(); }, 1000); if (TB) try { TB.bars(false); } catch (e) {}
    if (PC) { document.body.classList.add("win"); PC.on("go", A.go); PC.on("wake", () => LOAD.again()); const u = x => { upd = x; fresh(); }; PC.on("update", u); PC.updateState().then(u); PC.autostart().then(v => { auto = v; }); }
  };
  Object.assign(window.DEVICE, { seen, page: p => { p = p || "money"; const [k, a] = p.split(":"); return k === "sym" ? "stock:" + a : OLD[k] || p; }, set: s => { if (!s.startsWith("bot2:")) return false; choose(s.slice(5)); return true; } });
  // the settings that the installed phone app hands over after his yes
  window.tbImport = d => { try { const o = JSON.parse(decodeURIComponent(escape(atob(d)))); if (o.tb_akid && !String(o.tb_akid).startsWith("PK")) throw new Error("only paper keys are allowed"); ["tb_token", "tb_repo", "tb_akid", "tb_asec", "tb_ctok"].forEach(k => { if (typeof o[k] === "string") LS.setItem(k, o[k]); }); config(); location.reload(); } catch (e) { A.ui.say("The settings could not be copied: " + e.message); } };
})();
