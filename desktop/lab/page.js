// Copies the pages of the Lab into the Windows program.
const fs = require("fs"), path = require("path"), FROM = path.join(__dirname, "..", "..", "lab"), OUT = path.join(__dirname, "..", "labpage");
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT); let n = 0;
for (const f of fs.readdirSync(FROM)) if (/^(index\.html|\w+\.js|lab\.css|eclipse\.css|memo\.css|obs\.css|[\w-]+\.webp|icon\.svg|logo\.svg|comm\.woff2|spectral-\d+\.woff2)$/.test(f) && f !== "sw.js") { fs.copyFileSync(path.join(FROM, f), path.join(OUT, f)); n++; }
fs.cpSync(path.join(FROM, "gal"), path.join(OUT, "gal"), { recursive: true });      // the maps and surfaces of the galaxy
fs.cpSync(path.join(FROM, "room"), path.join(OUT, "room"), { recursive: true });    // the pictures of the Observatory
console.log("Lab pages ready:", n, "files");
