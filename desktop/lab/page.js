// Copies the pages of the Lab into the Windows program.
const fs = require("fs"), path = require("path"), FROM = path.join(__dirname, "..", "..", "lab"), OUT = path.join(__dirname, "..", "labpage");
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT); let n = 0;
for (const f of fs.readdirSync(FROM)) if (/^(index\.html|\w+\.js|lab\.css|icon\.svg|plex-.+)$/.test(f) && f !== "sw.js") { fs.copyFileSync(path.join(FROM, f), path.join(OUT, f)); n++; }
console.log("Lab pages ready:", n, "files");
