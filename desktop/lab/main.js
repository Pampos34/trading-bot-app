// The Lab for Windows: a window for the pages in lab/. It only reads: every request that is not a plain question (GET) is stopped here, except the note of the Start button (asks/, branch lab-asks),
// and only two services can be reached at all. The connection is kept encrypted by the Windows account.
const { app, BrowserWindow, ipcMain, protocol, session, shell, Menu, safeStorage, screen, powerMonitor } = require("electron");
const path = require("path"), fs = require("fs"), net = require("net");

const PLAIN = !!process.env.LAB_TEST && !app.isPackaged, QUIET = !!process.env.LAB_TEST, HOME = "app://lab/", PAGE = path.join(__dirname, "..", "labpage"), PIPE = process.platform === "win32" ? "\\\\.\\pipe\\tradingbot-handoff" : "/tmp/tradingbot-handoff.sock";
if (process.env.LAB_USERDATA) app.setPath("userData", process.env.LAB_USERDATA); else app.setPath("userData", path.join(app.getPath("appData"), "trading-lab"));
app.setAppUserModelId("gr.tradebot.lab");
if (!app.requestSingleInstanceLock()) app.quit();
const HOSTS = ["https://api.github.com", "https://paper-api.alpaca.markets", "https://data.alpaca.markets"];      // the real-money address is not here
const CSP = `default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' ${HOSTS.join(" ")}; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'`;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".gz": "application/octet-stream" };
protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// ---------- what it remembers ----------
const F = () => path.join(app.getPath("userData"), "settings.bin"); let store = {}, timer = null;
function read() { for (const f of [F(), F() + ".old"]) try { const b = fs.readFileSync(f); store = JSON.parse(PLAIN ? b.toString() : safeStorage.decryptString(b)); return; } catch (e) { /* first start, or another Windows account */ } }
function write() { clearTimeout(timer); timer = null; if (!PLAIN && !safeStorage.isEncryptionAvailable()) return; try { const f = F(), t = JSON.stringify(store); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + ".tmp", PLAIN ? t : safeStorage.encryptString(t)); if (fs.existsSync(f)) fs.copyFileSync(f, f + ".old"); fs.renameSync(f + ".tmp", f); } catch (e) { /* tried again with the next change */ } }
function set(k, v) { if (typeof k !== "string" || !/^(tb|lab)_\w{1,40}$/.test(k) || v !== null && (typeof v !== "string" || v.length > 1e6)) return; if (v === null) delete store[k]; else store[k] = v; if (!timer) timer = setTimeout(write, 300); }

// ---------- the window ----------
let win = null;
function open() {
  if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); return; }
  let b = {}; try { b = JSON.parse(store.lab_win || "{}"); } catch (e) { /* default place */ } if (!screen.getAllDisplays().some(d => b.x < d.workArea.x + d.workArea.width - 60 && b.x + b.width > d.workArea.x + 60 && b.y >= d.workArea.y - 10 && b.y < d.workArea.y + d.workArea.height - 60)) b = {};
  win = new BrowserWindow({ width: 1480, height: 920, ...(b.width ? { x: b.x, y: b.y, width: b.width, height: b.height } : {}), minWidth: 980, minHeight: 620, show: false, backgroundColor: "#0a0e12", title: "Lab", icon: path.join(__dirname, "icon.ico"), titleBarStyle: "hidden", titleBarOverlay: { color: "#0a0e12", symbolColor: "#c5cfd6", height: 43 },
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: false, backgroundThrottling: false } });
  if (b.max) win.maximize();
  const out = u => { if (/^https:\/\//.test(u)) shell.openExternal(u); };
  win.webContents.setWindowOpenHandler(({ url }) => { out(url); return { action: "deny" }; }); win.webContents.on("will-navigate", (e, u) => { if (!u.startsWith(HOME)) { e.preventDefault(); out(u); } });
  win.webContents.on("context-menu", (e, p) => { if (p.isEditable) Menu.buildFromTemplate([{ role: "cut" }, { role: "copy" }, { role: "paste" }]).popup(); else if (p.selectionText) Menu.buildFromTemplate([{ role: "copy" }]).popup(); });
  win.webContents.on("render-process-gone", (e, d) => { if (d.reason !== "clean-exit" && win) win.reload(); });
  const keep = () => { if (win && !win.isMinimized()) set("lab_win", JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); }; ["resized", "moved", "maximize", "unmaximize"].forEach(e => win.on(e, keep));
  const hid = store.lab_hid; set("lab_hid", null); win.once("ready-to-show", () => { if (hid) win.minimize(); else win.show(); }); win.on("closed", () => { win = null; }); win.on("focus", () => { if (Date.now() - looked > 6e4) look(); });
  if (QUIET) setTimeout(() => win && win.loadURL(HOME), 1000); else win.loadURL(HOME);
}

// ---------- the connection from the Trading Bot program on the same PC. Both screens show the same number; he says yes there ----------
function fromBot() {
  const no = String(1000 + Math.floor(Math.random() * 9000)); if (win) win.webContents.send("number", no);
  return new Promise((ok, bad) => {
    const s = net.connect(PIPE); let t = ""; const end = m => { clearTimeout(late); s.destroy(); bad(new Error(m)); }, late = setTimeout(() => end("no answer from the Trading Bot program"), 120000);
    s.on("connect", () => s.write(JSON.stringify({ ask: "settings", no }) + "\n")); s.on("error", () => end("open the Trading Bot program on this PC first (its newest version), then press the button again"));
    s.on("data", d => { t += d; if (t.length > 20000) return end("a strange answer arrived"); if (!t.includes("\n")) return; clearTimeout(late); s.end(); try { const a = JSON.parse(t); if (!a.ok) throw new Error(a.why || "you said no"); ok(a.o); } catch (e) { bad(e); } }); s.on("close", () => { if (!t.includes("\n")) end("the Trading Bot program did not hand anything over"); });
  });
}

// ---------- updates: looked for every five minutes, loaded quietly, installed by itself when nobody touched the PC for two minutes (or at once with the button) ----------
let updater = null, update = { state: "none" }, looked = 0; const tell = u => { update = u; if (win) win.webContents.send("update", u); }, look = () => { looked = Date.now(); if (updater && update.state !== "ready" && update.state !== "loading") updater.checkForUpdates().catch(() => {}); };
function updates() { if (!app.isPackaged || QUIET) return; updater = require("electron-updater").autoUpdater; updater.autoInstallOnAppQuit = true; updater.disableDifferentialDownload = true; updater.on("update-available", i => tell({ state: "loading", version: i.version })); updater.on("update-downloaded", i => tell({ state: "ready", version: i.version })); updater.on("update-not-available", () => tell({ state: "newest" })); updater.on("error", () => tell({ state: "none" })); setTimeout(look, 8000); setInterval(look, 3e5); setInterval(idle, 2e4); }
function idle() { if (update.state !== "ready" || store.lab_tried === update.version || !require("./when.js")(powerMonitor.getSystemIdleTime(), win && win.isVisible() && !win.isMinimized(), win && win.isFocused())) return; set("lab_tried", update.version); set("lab_hid", win && win.isMinimized() ? "1" : null); write(); updater.quitAndInstall(true, true); }

const ours = e => e.senderFrame && e.senderFrame.url.startsWith(HOME);
ipcMain.on("boot", e => { e.returnValue = ours(e) || !e.senderFrame.url || e.senderFrame.url === "about:blank" ? { store, version: app.getVersion(), update } : null; }); ipcMain.on("set", (e, k, v) => { if (ours(e)) set(k, v); }); ipcMain.handle("frombot", e => { if (!ours(e)) throw new Error("not allowed"); return fromBot(); }); ipcMain.on("install", e => { if (ours(e) && update.state === "ready") { write(); updater.quitAndInstall(true, true); } });
app.on("second-instance", open); app.on("before-quit", () => timer && write()); app.on("window-all-closed", () => app.quit());
app.whenReady().then(() => {
  read(); if (app.isPackaged && !QUIET) app.setAsDefaultProtocolClient("tradinglab");      // so that the Trading Bot program can open the Lab
  protocol.handle("app", async q => { const u = new URL(q.url), f = path.normalize(path.join(PAGE, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname))); if (u.host !== "lab" || !f.startsWith(PAGE + path.sep)) return new Response("", { status: 404 }); try { return new Response(await fs.promises.readFile(f), { headers: { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "content-security-policy": CSP, "cache-control": "no-store" } }); } catch (e) { return new Response("", { status: 404 }); } });
  const S = session.defaultSession, web = { urls: ["https://*/*", "http://*/*", "wss://*/*", "ws://*/*"] }; S.setPermissionRequestHandler((w, p, cb) => cb(p === "clipboard-sanitized-write" || p === "fullscreen")); S.setPermissionCheckHandler((w, p) => p === "clipboard-sanitized-write" || p === "fullscreen");
  // the note of the Start button: one new small file on the side branch, with nothing in it but the number of a waiting experiment
  const note = d => { try { if (d.method !== "PUT" || !/^https:\/\/api\.github\.com\/repos\/[\w.-]+\/[\w.-]+\/contents\/asks\/\d{10,16}-[a-z0-9]{4,12}\.json$/.test(d.url)) return false; const b = JSON.parse(Buffer.concat(d.uploadData.map(q => q.bytes)).toString()); return b.branch === "lab-asks" && !b.sha && /^\{"run":\d{1,9}\}$/.test(Buffer.from(b.content, "base64").toString()); } catch (e) { return false; } };
  S.webRequest.onBeforeRequest(web, (d, cb) => cb({ cancel: !["GET", "OPTIONS"].includes(d.method) && !note(d) || !(d.url.startsWith("https://") && HOSTS.some(h => d.url.startsWith(h + "/"))) && !(QUIET && d.url.startsWith("http://127.0.0.1:")) }));
  S.webRequest.onHeadersReceived({ urls: HOSTS.map(h => h + "/*") }, (d, cb) => { const h = Object.fromEntries(Object.entries(d.responseHeaders || {}).filter(([k]) => !/^access-control-/i.test(k))); Object.assign(h, { "access-control-allow-origin": ["app://lab"], "access-control-expose-headers": ["*"], "access-control-allow-methods": ["GET, PUT"], "access-control-allow-headers": ["authorization,accept,if-none-match,cache-control,pragma,apca-api-key-id,apca-api-secret-key"] }); cb({ responseHeaders: h, ...(d.method === "OPTIONS" ? { statusLine: "HTTP/1.1 200 OK" } : {}) }); });
  Menu.setApplicationMenu(null); open(); updates();
});
