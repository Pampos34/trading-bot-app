// Trading Bot for Windows: the program around the page. It keeps the keys (encrypted by Windows), and gives the page
// a tray icon, a small always-on-top window, notifications, files and updates. The page itself has no access to the PC.
const { app, BrowserWindow, ipcMain, protocol, session, shell, Tray, Menu, nativeImage, Notification, dialog, safeStorage, screen, globalShortcut, powerMonitor } = require("electron");
const path = require("path"), fs = require("fs"), net = require("net");

const TEST = !app.isPackaged && process.env.TB_TEST || process.env.TB_SMOKE || "";
if (process.env.TB_USERDATA) app.setPath("userData", process.env.TB_USERDATA);
app.setAppUserModelId("gr.tradebot.desktop");
if (!app.requestSingleInstanceLock()) app.quit();

const PAGE = path.join(__dirname, "page"), HOME = "app://tb/";
// The only places this program may talk to. Alpaca's real-money address is not on the list, so it cannot reach that account.
const HOSTS = ["https://api.github.com", "https://paper-api.alpaca.markets", "https://data.alpaca.markets", "wss://stream.data.alpaca.markets", "https://api.frankfurter.dev", "https://api.frankfurter.app", "https://raw.githubusercontent.com"];
const CSP = `default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' ${HOSTS.join(" ")}; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'`;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".json": "application/json" };

protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// ---------- what the program remembers ----------
// Two files, both encrypted with the Windows account (DPAPI): the settings with the keys, and the last data for a quick start.
const file = n => path.join(app.getPath("userData"), n);
const FILES = { settings: "settings.bin", cache: "cache.bin" }, isCache = k => k === "tb_cache" || k.startsWith("dk_c_");
let store = {}, saveT = {}, plainOk = false, storeNote = "";
function readStore() {
  for (const [part, name] of Object.entries(FILES)) for (const f of [file(name), file(name + ".old")]) {
    try { const raw = fs.readFileSync(f), txt = raw[0] === 123 ? (plainOk ? raw.toString("utf8") : "{}") : safeStorage.decryptString(raw); Object.assign(store, JSON.parse(txt)); break; }
    catch (e) { if (e.code !== "ENOENT" && part === "settings" && f.endsWith(".bin")) storeNote = "Your saved settings could not be read on this Windows account. Please enter them again."; }
  }
}
function writeStore(part) {
  clearTimeout(saveT[part]); saveT[part] = null;
  const o = Object.fromEntries(Object.entries(store).filter(([k]) => isCache(k) === (part === "cache"))), txt = JSON.stringify(o), f = file(FILES[part]);
  let buf;
  if (safeStorage.isEncryptionAvailable() && !plainOk) buf = safeStorage.encryptString(txt);
  else if (plainOk) buf = Buffer.from(txt);
  else { storeNote = "Windows encryption is not available, so your keys are kept only until you close the program."; return; }
  try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + ".tmp", buf); if (part === "settings" && fs.existsSync(f)) fs.copyFileSync(f, f + ".old"); fs.renameSync(f + ".tmp", f); }
  catch (e) { storeNote = "The settings could not be saved: " + e.message; }
}
const flush = () => Object.keys(saveT).forEach(p => saveT[p] && writeStore(p));
function setKey(k, v, from) {
  if (typeof k !== "string" || !/^(tb|dk)_[\w-]{1,60}$/.test(k) || v !== null && (typeof v !== "string" || v.length > 2e7)) return;
  if (v === null) delete store[k]; else store[k] = v;
  const part = isCache(k) ? "cache" : "settings"; if (!saveT[part]) saveT[part] = setTimeout(() => writeStore(part), part === "cache" ? 4000 : 300);
  if (!isCache(k)) BrowserWindow.getAllWindows().forEach(w => { if (w.webContents !== from) w.webContents.send("store", k, v); });
}

// ---------- windows ----------
let main = null, widget = null, tray = null, quitting = false, last = null, update = { state: "none" };
const pops = new Set(), hiddenStart = process.argv.includes("--hidden");
const prefs = o => ({ preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: false, backgroundThrottling: false, ...o });
// (the test tool needs a moment to attach to a new window before its page starts)
const load = (w, p) => TEST ? setTimeout(() => w.isDestroyed() || w.loadURL(HOME + p), 1200) : w.loadURL(HOME + p);
function guard(w) {
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: "deny" }; });
  w.webContents.on("will-navigate", (e, url) => { if (!url.startsWith(HOME)) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  w.webContents.on("context-menu", (e, p) => { if (p.isEditable) Menu.buildFromTemplate([{ role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }]).popup(); else if (p.selectionText) Menu.buildFromTemplate([{ role: "copy" }]).popup(); });
}
function place(key, w, h) {      // the window comes back where it was, if that screen is still there
  let b; try { b = JSON.parse(store[key] || "null"); } catch (e) {}
  if (b && screen.getAllDisplays().some(d => b.x < d.workArea.x + d.workArea.width - 60 && b.x + b.width > d.workArea.x + 60 && b.y >= d.workArea.y - 10 && b.y < d.workArea.y + d.workArea.height - 60)) return b;
  return { width: w, height: h };
}
const bar = () => ({ color: "#0c0d10", symbolColor: "#a0a6b1", height: 36 });
function openMain(show = true) {
  if (main) { if (show) { if (main.isMinimized()) main.restore(); main.show(); main.focus(); } return main; }
  const b = place("dk_win", 1480, 920);
  main = new BrowserWindow({ ...b, minWidth: 980, minHeight: 620, show: false, backgroundColor: "#0c0d10", title: "Trading Bot", icon: path.join(__dirname, "icon.ico"),
    titleBarStyle: "hidden", titleBarOverlay: bar(), webPreferences: prefs() });
  guard(main); if (b.max) main.maximize(); load(main, "index.html");
  main.once("ready-to-show", () => { if (show) main.show(); });
  const keep = () => { if (main && !main.isMinimized() && !main.isFullScreen()) setKey("dk_win", JSON.stringify({ ...main.getNormalBounds(), max: main.isMaximized() })); };
  main.on("resized", keep); main.on("moved", keep); main.on("maximize", keep); main.on("unmaximize", keep);
  const vis = () => main && main.webContents.send("hidden", !main.isVisible() || main.isMinimized());
  ["show", "hide", "minimize", "restore"].forEach(e => main.on(e, vis));
  main.on("close", e => { if (!quitting && store.dk_tray !== "0") { e.preventDefault(); main.hide(); if (!store.dk_traytold) { setKey("dk_traytold", "1"); note("Trading Bot keeps watching", "It is still running next to the clock. Right-click its icon there to close it completely."); } } });
  main.on("focus", () => { if (updater && Date.now() - checkedAt > 6e4) check(false); });      // the X only hides the program, so opening it again must look for updates too
  main.on("closed", () => { main = null; if (!quitting) app.quit(); });
  main.webContents.on("render-process-gone", (e, d) => { if (d.reason !== "clean-exit" && main) main.reload(); });
  return main;
}
function openPop(view) {
  if (typeof view !== "string" || view.length > 120 || pops.size > 7) return;
  const w = new BrowserWindow({ width: 1000, height: 700, minWidth: 520, minHeight: 360, backgroundColor: "#0c0d10", title: "Trading Bot", icon: path.join(__dirname, "icon.ico"), titleBarStyle: "hidden", titleBarOverlay: bar(), webPreferences: prefs() });
  guard(w); pops.add(w); w.on("closed", () => pops.delete(w)); load(w, "index.html#pop=" + encodeURIComponent(view));
}
function toggleWidget(on = !widget) {
  if (!on) { if (widget) widget.close(); return; }
  if (widget) return;
  const b = place("dk_wwin", 300, 176), wa = screen.getPrimaryDisplay().workArea;
  widget = new BrowserWindow({ x: b.x ?? wa.x + wa.width - 320, y: b.y ?? wa.y + wa.height - 196, width: 300, height: 176, frame: false, transparent: true, resizable: false, maximizable: false, skipTaskbar: true, alwaysOnTop: true, show: false, title: "Trading Bot balance", webPreferences: prefs() });
  guard(widget); widget.setAlwaysOnTop(true, "floating"); load(widget, "widget.html");
  widget.once("ready-to-show", () => { widget.showInactive(); if (last) widget.webContents.send("push", last); });
  widget.on("moved", () => setKey("dk_wwin", JSON.stringify(widget.getBounds())));
  widget.on("closed", () => { widget = null; setKey("dk_widget", quitting ? store.dk_widget || "0" : "0"); menu(); });
  setKey("dk_widget", "1"); menu();
}
function note(title, body, view) {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: String(title).slice(0, 100), body: String(body).slice(0, 400), icon: path.join(__dirname, "icon.png") });
  n.on("click", () => { openMain(); if (view) main.webContents.send("go", view); }); n.show();
}
function menu() {
  if (!tray) return;
  const l = last, m = Menu.buildFromTemplate([
    { label: l ? `${l.eq}   ${l.day}` : "Trading Bot", enabled: false }, ...(l && l.next ? [{ label: l.next, enabled: false }] : []), { type: "separator" },
    { label: "Open", click: () => openMain() }, { label: "Small window on top", type: "checkbox", checked: !!widget, click: () => toggleWidget() },
    ...(update.state === "ready" ? [{ label: "Install the update and restart", click: install }] : [{ label: "Check for updates", click: () => check(true) }]), { type: "separator" },
    { label: "Close completely", click: () => { quitting = true; app.quit(); } }]);
  tray.setContextMenu(m); tray.setToolTip((l ? `Trading Bot  ${l.eq}\n${l.day} today${l.next ? "\n" + l.next : ""}` : "Trading Bot").slice(0, 127));
}

// ---------- updates: a newer version is downloaded quietly and installed when he says so, or when the program closes ----------
let updater = null, asked = false;
function setUpdate(u) { update = u; if (main) main.webContents.send("update", update); menu(); }
function startUpdates() {
  if (!app.isPackaged || process.env.TB_SMOKE) return;
  updater = require("electron-updater").autoUpdater; updater.autoDownload = true; updater.autoInstallOnAppQuit = true; updater.allowDowngrade = false;
  updater.on("update-available", i => setUpdate({ state: "loading", version: i.version, pct: 0 }));
  updater.on("download-progress", p => setUpdate({ ...update, state: "loading", pct: Math.round(p.percent) }));
  updater.on("update-downloaded", i => { setUpdate({ state: "ready", version: i.version }); note("A new version is ready", "Open Trading Bot and press “Restart to update”, or it installs itself the next time you close the program."); });
  updater.on("update-not-available", () => { setUpdate({ state: "newest", at: Date.now() }); if (asked) note("Trading Bot is up to date", "You have version " + app.getVersion() + "."); asked = false; });
  updater.on("error", e => { setUpdate({ state: "error", msg: String(e.message || e).split("\n")[0].slice(0, 160) }); asked = false; });
  setTimeout(() => check(false), 8000); setInterval(() => check(false), 3e5); setInterval(idle, 2e4);
}
let checkedAt = 0;
function check(byHand) { asked = byHand; checkedAt = Date.now(); if (byHand && updater && !["loading", "ready"].includes(update.state)) setUpdate({ state: "checking" }); if (updater && update.state !== "loading" && update.state !== "ready") updater.checkForUpdates().catch(() => {}); }
// Nobody has touched the PC for two minutes, or the window is out of sight: the new version goes in by itself and the program comes back the way it was
function idle() { if (update.state !== "ready" || store.dk_tried === update.version) return; const seen = main && main.isVisible() && !main.isMinimized(); if (asks || !require("./lab/when.js")(powerMonitor.getSystemIdleTime(), seen || pops.size, main && main.isFocused())) return; setKey("dk_tried", update.version); setKey("dk_hid", seen ? null : "1"); install(); }
function install() { if (update.state === "ready") { quitting = true; flush(); updater.quitAndInstall(true, true); } }

// ---------- the Lab, the second program on this PC ----------
// It can ask for the connection. Nothing is given without his yes here, and both programs show the same number.
const PIPE = process.platform === "win32" ? "\\\\.\\pipe\\tradingbot-handoff" : "/tmp/tradingbot-handoff.sock"; let asks = 0;
function handoff() {
  const s = net.createServer(c => { let t = ""; const say = o => { try { c.end(JSON.stringify(o) + "\n"); } catch (e) { /* the Lab was closed */ } }; c.on("error", () => {}); c.setTimeout(125000, () => c.destroy());
    c.on("data", async d => { t += d; if (t.length > 500) return c.destroy(); if (!t.includes("\n")) return; let q; try { q = JSON.parse(t); } catch (e) { return c.destroy(); } t = ""; if (q.ask !== "settings" || !/^\d{4}$/.test(q.no)) return c.destroy(); if (asks) return say({ ok: false, why: "the question is already open in the Trading Bot program" });
      if (!store.tb_token) return say({ ok: false, why: "the Trading Bot program has no connection yet" }); asks = 1; openMain();
      const ans = TEST ? { response: process.env.TB_HAND === "no" ? 0 : 1 } : await dialog.showMessageBox(main, { type: "question", title: "Trading Bot", message: "Connect the Lab program on this PC?", detail: `The Lab shows the number ${q.no}. Say yes only if you see the same number there.\n\nIt gets the read-only GitHub access and the paper keys. The Lab only reads. It cannot place an order.`, buttons: ["No", "Yes, connect"], defaultId: 0, cancelId: 0, noLink: true }).catch(() => ({ response: 0 })); asks = 0;
      if (ans.response !== 1) return say({ ok: false, why: "you said no in the Trading Bot program" }); const o = {}; ["tb_token", "tb_repo", "tb_akid", "tb_asec"].forEach(k => { if (store[k]) o[k] = store[k]; }); if (o.tb_akid && !o.tb_akid.startsWith("PK")) { delete o.tb_akid; delete o.tb_asec; } say({ ok: true, o }); }); });
  s.on("error", () => {}); if (process.platform !== "win32") try { fs.unlinkSync(PIPE); } catch (e) { /* none left over */ } s.listen(PIPE); app.on("will-quit", () => s.close());
}
function openLab() { if (TEST) return; if (app.getApplicationNameForProtocol("tradinglab://open")) shell.openExternal("tradinglab://open"); else shell.openExternal("https://github.com/Pampos34/trading-bot-app/releases/latest/download/Lab-Setup.exe"); }

// ---------- what the page may ask for ----------
const ours = e => e.senderFrame && e.senderFrame.url.startsWith(HOME);
const on = (ch, f) => ipcMain.on(ch, (e, ...a) => { if (ours(e)) f(e, ...a); });
const handle = (ch, f) => ipcMain.handle(ch, (e, ...a) => { if (!ours(e)) throw new Error("not allowed"); return f(e, ...a); });
on("boot", e => { e.returnValue = { store, version: app.getVersion(), note: storeNote, test: !!TEST, packaged: app.isPackaged }; });
on("set", (e, k, v) => setKey(k, v, e.sender));
on("note", (e, t, b, v) => note(t, b, v));
on("pop", (e, v) => openPop(v));
on("widget", (e, v) => toggleWidget(v));
on("open", (e, v) => { openMain(); if (v) main.webContents.send("go", v); });
on("push", (e, o) => { if (!main || e.sender !== main.webContents) return; const same = last && last.eq === o.eq && last.next === o.next; last = o; if (widget) widget.webContents.send("push", o); if (main && o.title) main.setTitle(o.title); if (!same) menu(); });
on("full", (e, v) => main && main.setFullScreen(typeof v === "boolean" ? v : !main.isFullScreen()));
handle("idle", () => main && main.isVisible() && main.isFocused() ? powerMonitor.getSystemIdleTime() : 0);      // seconds without mouse or keyboard, only while this window is in front
on("ontop", (e, v) => { const w = BrowserWindow.fromWebContents(e.sender); if (w) w.setAlwaysOnTop(!!v); });
on("update-check", () => check(true)); on("update-install", install);
on("lab", openLab); handle("haslab", () => !!app.getApplicationNameForProtocol("tradinglab://open"));
handle("update", () => update);
handle("autostart", (e, v) => { if (process.platform !== "win32" || !app.isPackaged) return false; if (typeof v === "boolean") app.setLoginItemSettings({ openAtLogin: v, args: ["--hidden"] }); return app.getLoginItemSettings({ args: ["--hidden"] }).openAtLogin; });
const clean = n => String(n).replace(/[^\w .-]/g, "_").slice(0, 80);
handle("save", async (e, name, text) => {
  const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), { defaultPath: path.join(app.getPath("documents"), clean(name)) });
  if (r.canceled) return null; fs.writeFileSync(r.filePath, /\.csv$/i.test(r.filePath) ? "\ufeff" + String(text).replace(/^\ufeff/, "") : String(text)); return r.filePath;
});
handle("pdf", async (e, name, html) => {
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, javascript: false } });
  try { const t = path.join(app.getPath("temp"), `tb-report-${process.pid}.html`); fs.writeFileSync(t, String(html)); await w.loadFile(t); const buf = await w.webContents.printToPDF({ printBackground: true, pageSize: "A4" }); fs.unlinkSync(t);
    if (TEST) return buf.length;
    const r = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), { defaultPath: path.join(app.getPath("documents"), clean(name)) });
    if (r.canceled) return null; fs.writeFileSync(r.filePath, buf); shell.openPath(r.filePath); return r.filePath; } finally { w.destroy(); }
});

app.on("second-instance", () => openMain());
app.on("before-quit", () => { quitting = true; flush(); });
app.on("window-all-closed", () => app.quit());
app.whenReady().then(() => {
  plainOk = !!process.env.TB_TEST && !app.isPackaged; readStore();
  protocol.handle("app", async req => {
    const u = new URL(req.url), f = path.normalize(path.join(PAGE, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname)));
    if (u.host !== "tb" || !f.startsWith(PAGE + path.sep)) return new Response("", { status: 404 });
    try { return new Response(await fs.promises.readFile(f), { headers: { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "content-security-policy": CSP, "cache-control": "no-store" } }); } catch (e) { return new Response("", { status: 404 }); }
  });
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((w, p, cb) => cb(["notifications", "clipboard-sanitized-write"].includes(p)));
  ses.setPermissionCheckHandler((w, p) => ["notifications", "clipboard-sanitized-write"].includes(p));
  // GitHub and Alpaca answer web pages; this makes sure they also accept this program's own address
  ses.webRequest.onHeadersReceived({ urls: HOSTS.filter(h => h.startsWith("https")).map(h => h + "/*") }, (d, cb) => {
    const h = Object.fromEntries(Object.entries(d.responseHeaders || {}).filter(([k]) => !/^access-control-/i.test(k)));
    h["access-control-allow-origin"] = ["app://tb"]; h["access-control-expose-headers"] = ["*"]; h["access-control-allow-methods"] = ["GET,POST,PATCH,PUT,DELETE,OPTIONS"];
    h["access-control-allow-headers"] = ["authorization,accept,content-type,cache-control,pragma,apca-api-key-id,apca-api-secret-key,x-github-api-version"];
    cb({ responseHeaders: h, ...(d.method === "OPTIONS" ? { statusLine: "HTTP/1.1 200 OK" } : {}) });
  });
  Menu.setApplicationMenu(null);
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, process.platform === "win32" ? "icon.ico" : "icon.png")).resize(process.platform === "win32" ? {} : { width: 16 })); tray.on("click", () => openMain()); menu();
  const hid = store.dk_hid; setKey("dk_hid", null); openMain(!hiddenStart && !hid); if (store.dk_widget === "1") toggleWidget(true);
  try { globalShortcut.register("Control+Alt+T", () => { if (main && main.isVisible() && main.isFocused()) main.hide(); else openMain(); }); } catch (e) {}
  powerMonitor.on("resume", () => main && main.webContents.send("wake"));
  startUpdates(); handoff();
});
