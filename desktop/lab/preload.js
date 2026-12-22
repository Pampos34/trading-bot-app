// The few things the pages may ask the program for.
const { contextBridge, ipcRenderer } = require("electron"), b = ipcRenderer.sendSync("boot"), mem = { ...b.store }; let onUpdate = null, onNumber = null, up = b.update;
ipcRenderer.on("update", (e, u) => { up = u; if (onUpdate) onUpdate(u); }); ipcRenderer.on("number", (e, n) => onNumber && onNumber(n));
contextBridge.exposeInMainWorld("DKS", { getItem: k => Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null, setItem: (k, v) => { v = String(v); if (mem[k] !== v) { mem[k] = v; ipcRenderer.send("set", k, v); } }, removeItem: k => { if (k in mem) { delete mem[k]; ipcRenderer.send("set", k, null); } } });
contextBridge.exposeInMainWorld("DKB", { version: b.version, fromBot: f => { onNumber = f || null; return ipcRenderer.invoke("frombot").finally(() => { onNumber = null; }); }, update: f => { onUpdate = f; f(up); }, install: () => ipcRenderer.send("install") });
