// Bot 2.0 on the test PC: connect the real account and choose what it trades.
// The keys are locked here, on the phone, with the PC's public key (two.json, "lock"). Only that PC can open them. They are never saved on the phone,
// and GitHub only ever sees the locked text, which is deleted as soon as the PC has it.
(() => {
  const { PAGES, ask, toast, put, $1, seg, buzz } = DK, sec = (t, b, id = "") => `<section class="sec"${id ? ` id="${id}"` : ""}><header><h3>${t}</h3></header>${b}</section>`;
  let T2 = null, err = "", busy = false, sent = 0, want = null, wantT = 0;
  const alive = () => T2 && Date.now() / 1000 - T2.t < (T2.state === "closed" || T2.state === "off" ? 700 : 240);
  const NAME = { off: "Switched off", paper: "Paper account", live: "Real money" }, STATE = { off: "Switched off", starting: "Starting", preparing: "Preparing the day", waiting: "Waiting for the opening", watching: "Watching", trading: "Trading", paused: "Buying is paused", closed: "The exchange is closed", trouble: "Something is not well" };

  async function setVar(k, v) {
    let r = await gh("/" + k, { method: "PATCH", body: JSON.stringify({ name: k, value: v }) });
    if (r.status === 404) r = await gh("", { method: "POST", body: JSON.stringify({ name: k, value: v }) });
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? "GitHub refused the control token (Control page)" : "GitHub answered " + r.status);
  }
  async function lockFor(pub, o) {
    const raw = Uint8Array.from(atob(pub), c => c.charCodeAt(0)), key = await crypto.subtle.importKey("spki", raw, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
    return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, key, new TextEncoder().encode(JSON.stringify(o))))));
  }
  async function load2() {
    if (busy || view !== "two" || !cfg().token) return; busy = true;
    try { T2 = await getFile("two.json", "bot2-live"); err = T2 ? "" : "Bot 2.0 has not reported yet."; if (sent && T2 && T2.keys && T2.keys.t * 1000 > sent - 60000) { sent = 0; gh("/BOT2_KEYS", { method: "DELETE" }).catch(() => {}); } if (want && T2 && (T2.want === want || Date.now() - wantT > 90000)) want = null; } catch (e) { err = navigator.onLine ? e.message : "No internet"; }
    busy = false; const r = document.getElementById("t2a"); if (r) draw(r.closest("#desk") || document);
  }
  function draw(r) {
    const on = alive(), m = want || (T2 ? T2.want || T2.mode : "off"), k = T2 && T2.keys;
    put($1(r, "#t2a"), sec("Bot on your test PC", !T2 ? `<p class="note">${esc(err || "Loading…")}</p>` : `<div class="huge" style="font-size:26px">${on ? esc(STATE[T2.state] || T2.state) : "No sign of life"}</div><p class="note" style="margin-top:8px">${on ? `${NAME[T2.mode]}. ` : ""}Last sign ${ago(new Date(T2.t * 1000).toISOString())}.${T2.why ? " " + esc(T2.why) + "." : ""}${T2.trouble ? " " + esc(T2.trouble) + "." : ""}</p>`));
    put($1(r, "#t2m"), T2 ? seg("t2s", [["off", "Off"], ["paper", "Paper"], ["live", "Real money"]], m) + `<p class="note" style="margin-top:10px">${want ? "Sent. The PC takes it over within seconds." : "Only one bot may trade your real account. When Bot 2.0 takes it over, the old bot can no longer trade."}</p>` : "");
    put($1(r, "#t2k"), k ? `<p class="note ${k.ok ? "up" : "down"}" style="margin-top:12px">${esc(k.text)}. ${ago(new Date(k.t * 1000).toISOString())}</p>` : sent ? `<p class="note" style="margin-top:12px">Sent, waiting for the PC.</p>` : "");
    const b = $1(r, "#t2b"); if (b) b.disabled = !(T2 && T2.lock && on);
    r.querySelectorAll("#t2s [data-k]").forEach(b => b.onclick = () => choose2(b.dataset.k));
  }
  async function choose2(k) {
    if (!T2 || k === (want || T2.want || T2.mode)) return; buzz(); if (!ctok()) return toast("The control token is missing (Control page)");
    if (k === "live" && !T2.has_live_keys) return toast("Send the keys of the real account first");
    const txt = k === "live" ? "<p>Bot 2.0 then trades your real account by itself. The stocks of the old strategies are sold and the money is divided among the six strategies.</p>" : k === "paper" ? "<p>Bot 2.0 then trades your paper account. Real money is not touched.</p>" : "<p>Bot 2.0 stops. It cancels its open orders and keeps the stocks. Nobody sells them until you switch it on again.</p>";
    if (!await ask(k === "live" ? "Trade with real money?" : k === "paper" ? "Trade the paper account?" : "Switch Bot 2.0 off?", txt, k === "live" ? "Yes, real money" : k === "paper" ? "Yes, paper" : "Switch off", k !== "paper")) return;
    try { await setVar("BOT2_MODE", k); want = k; wantT = Date.now(); toast("Sent to the PC"); } catch (e) { toast(e.message); } const r = document.getElementById("t2a"); if (r) draw(r.closest("#desk") || document);
  }
  PAGES.two = { mine: 1, nodata: 1, title: () => "Bot 2.0",
    mount(r) {
      r.innerHTML = `<div id="t2a"></div>${sec("What it trades", `<div id="t2m"></div>`)}${sec("Keys of the real account", `<div class="txt"><p>Copy them from the Alpaca app or website: real account, API Keys. They are locked on this phone so that only your test PC can open them. This phone does not keep them.</p></div><div class="frm"><label for="t2i">Key ID, starts with AK</label><input class="in" type="password" id="t2i" autocomplete="off" spellcheck="false" autocapitalize="off"><label for="t2x">Secret</label><input class="in" type="password" id="t2x" autocomplete="off" spellcheck="false" autocapitalize="off"><button class="b pri w" id="t2b" style="margin-top:16px;height:50px" disabled>Lock and send to the test PC</button></div><div id="t2k"></div>`)}`;
      $1(r, "#t2b").onclick = async e => {
        const b = e.currentTarget, id = $1(r, "#t2i").value.replace(/\s/g, ""), secret = $1(r, "#t2x").value.replace(/\s/g, ""); buzz();
        if (id.startsWith("PK")) return toast("That is a paper key. The real one starts with AK"); if (!/^AK[A-Z0-9]{10,}$/.test(id)) return toast("The Key ID starts with AK"); if (secret.length < 30) return toast("The secret is missing or cut off"); if (!ctok()) return toast("The control token is missing (Control page)");
        b.disabled = true;
        try { const t = await lockFor(T2.lock, { id, secret }); await setVar("BOT2_KEYS", t); sent = Date.now(); if (T2) T2.keys = null; $1(r, "#t2i").value = $1(r, "#t2x").value = ""; toast("Locked and sent"); } catch (x) { toast(x.message); }
        draw(r); };
      draw(r); load2(); },
    update() { load2(); } };
  setInterval(() => { if (view === "two" && !document.hidden) load2(); }, 4000);
})();
