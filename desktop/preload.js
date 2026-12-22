// The short list of things the page may ask the program to do. Nothing else of the PC is reachable from the page.
const { contextBridge, ipcRenderer } = require("electron");
const boot = ipcRenderer.sendSync("boot"), mem = { ...boot.store }, subs = {};
ipcRenderer.on("store", (e, k, v) => { if (v === null) delete mem[k]; else mem[k] = v; (subs.store || []).forEach(f => f(k)); });
["hidden", "go", "wake", "update", "push"].forEach(ch => ipcRenderer.on(ch, (e, x) => (subs[ch] || []).forEach(f => f(x))));
contextBridge.exposeInMainWorld("DKS", {
  getItem: k => Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null,
  setItem: (k, v) => { v = String(v); if (mem[k] === v) return; mem[k] = v; ipcRenderer.send("set", k, v); },
  removeItem: k => { if (k in mem) { delete mem[k]; ipcRenderer.send("set", k, null); } } });
contextBridge.exposeInMainWorld("DKB", {
  version: boot.version, note0: boot.note, test: boot.test, packaged: boot.packaged,
  on: (ch, f) => { if (["store", "hidden", "go", "wake", "update", "push"].includes(ch)) (subs[ch] = subs[ch] || []).push(f); },
  notify: (t, b, v) => ipcRenderer.send("note", t, b, v), pop: v => ipcRenderer.send("pop", v), widget: v => ipcRenderer.send("widget", v), open: v => ipcRenderer.send("open", v),
  push: o => ipcRenderer.send("push", o), theme: l => ipcRenderer.send("theme", l), full: () => ipcRenderer.send("full"), ontop: v => ipcRenderer.send("ontop", v),
  lab: () => ipcRenderer.send("lab"), hasLab: () => ipcRenderer.invoke("haslab"),
  updateState: () => ipcRenderer.invoke("update"), updateCheck: () => ipcRenderer.send("update-check"), updateInstall: () => ipcRenderer.send("update-install"),
  autostart: v => ipcRenderer.invoke("autostart", v), save: (n, t) => ipcRenderer.invoke("save", n, t), pdf: (n, h) => ipcRenderer.invoke("pdf", n, h) });
