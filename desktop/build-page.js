// Makes the page of the Windows program from the phone app's own index.html, so both always calculate with the same code.
// Every change below must find its place exactly; if the phone app changes there, the build stops instead of guessing.
const fs = require("fs"), path = require("path"), D = __dirname, OUT = path.join(D, "page");
let h = fs.readFileSync(path.join(D, "..", "index.html"), "utf8");
const swap = (a, b, n = 1) => { const c = h.split(a).length - 1; if (c !== n) throw new Error(`build-page: expected ${n} time(s), found ${c}: ${a.slice(0, 80)}`); h = h.split(a).join(b); };
{ const n = h.split("<!--m-->").length - 1; if (n !== 2) throw new Error("build-page: the phone parts were not found"); h = h.replace(/<!--m-->[\s\S]*?<!--\/m-->/g, ""); }      // the phone app's own look and screens stay out
swap("const LS = localStorage;", "const LS = window.DKS;");
swap('if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");', "");
swap('<link rel="manifest" href="manifest.json">', "");
swap("navigator.serviceWorker.ready.then(r => r.showNotification(", "Promise.resolve().then(() => DKN(", 2);
swap("const a = document.createElement(\"a\"); a.href = URL.createObjectURL(new Blob([text], { type: \"text/csv\" })); a.download = name; a.click();", "DKB.save(name, text);");
h = h.replace(/on this phone/g, "on this PC").replace(/\bTap\b(?= |<)/g, "Click").replace(/([ >])tap (?=for|to |a |☆|↻)/g, "$1click ");
const lwc = "lightweight-charts.standalone.production.js";
const end = h.lastIndexOf("</body>"); if (end < 0) throw new Error("no </body>");
h = h.slice(0, end) + `<script src="${lwc}"></script>\n<script src="desktop.js"></script>\n<script src="pages.js"></script>\n<script src="lab.js"></script>\n<script src="live.js"></script>\n<script src="thelab.js"></script>\n<script src="views.js"></script>\n<script src="views2.js"></script>\n<script src="views3.js"></script>\n<script src="orderdesk.js"></script>\n<script src="trade.js"></script>\n<script>DK.start();</script>\n` + h.slice(end);
swap("</head>", `<link rel="stylesheet" href="desktop.css">\n<link rel="stylesheet" href="thelab.css">\n<link rel="stylesheet" href="look.css">\n<link rel="stylesheet" href="research.css">\n<link rel="stylesheet" href="trade.css">\n<script>window.DKN = (t, o) => DKB.notify(t, (o && o.body) || ""); Object.defineProperty(window, "PushManager", { value: undefined, configurable: true }); delete window.PushManager;</script>\n</head>`);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
fs.writeFileSync(path.join(OUT, "index.html"), h);
for (const f of ["desktop.js", "pages.js", "lab.js", "live.js", "thelab.js", "views.js", "views2.js", "views3.js", "orderdesk.js", "trade.js", "research.css", "trade.css", "desktop.css", "thelab.css", "look.css", "widget.html"]) fs.copyFileSync(path.join(D, "src", f), path.join(OUT, f));
fs.copyFileSync(path.join(D, "node_modules", "lightweight-charts", "dist", lwc), path.join(OUT, lwc));
for (const f of ["icon.svg", "icon-192.png"]) fs.copyFileSync(path.join(D, "..", f), path.join(OUT, f));
console.log("page ready", (h.length / 1024).toFixed(0) + " KB");
