// Puts together the page of the Windows program: exactly the files of the phone app, without the parts that only a browser needs.
const fs = require("fs"), path = require("path"), D = __dirname, UP = path.join(D, ".."), OUT = path.join(D, "page");
let h = fs.readFileSync(path.join(UP, "index.html"), "utf8");
const cut = re => { if (!re.test(h)) throw new Error("build-page: not found: " + re); h = h.replace(re, ""); };
cut(/<!--web-->[\s\S]*?<!--\/web-->\n?/); cut(/<link rel="manifest"[^>]*>\n?/);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, "app"), { recursive: true }); fs.writeFileSync(path.join(OUT, "index.html"), h);
fs.cpSync(path.join(UP, "app", "solar"), path.join(OUT, "app", "solar"), { recursive: true });      // the solar system with its surfaces
for (const [, f] of h.matchAll(/(?:src|href)="([^"]+)"/g)) { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.copyFileSync(path.join(UP, f), path.join(OUT, f)); }
fs.copyFileSync(path.join(D, "src", "widget.html"), path.join(OUT, "widget.html"));
for (const f of ["geist.woff2", "sheet-phone.webp", "sheet-pc.webp"]) fs.copyFileSync(path.join(UP, "app", f), path.join(OUT, "app", f));      // named only in app.css
console.log("page ready");
