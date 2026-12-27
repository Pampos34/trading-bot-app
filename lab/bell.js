// The time until the exchange in New York opens or closes, for both apps. Every element with data-bell is filled once a second.
// The calendar is worked out here, so it also runs without the internet. lab/test/bell.js compares it with the one of the trading app (app/core.js).
(w => {
  const DAY = 864e5, noon = d => Date.parse(d + "T12:00:00Z"), iso = t => new Date(t).toISOString().slice(0, 10), FREE = {};
  function holidays(y) {
    if (FREE[y]) return FREE[y];
    const at = (m, d) => Date.UTC(y, m - 1, d, 12), nth = (m, wd, n) => { const t = at(m, 1); return t + ((wd - new Date(t).getUTCDay() + 7) % 7 + 7 * (n - 1)) * DAY; }, L = [nth(1, 1, 3), nth(2, 1, 3), nth(9, 1, 1), nth(11, 4, 4)];
    [[1, 1], [6, 19], [7, 4], [12, 25]].forEach(([m, d]) => { const t = at(m, d), k = new Date(t).getUTCDay(); if (k === 0) L.push(t + DAY); else if (k !== 6) L.push(t); else if (m > 1) L.push(t - DAY); });
    const t = at(5, 31); L.push(t - (new Date(t).getUTCDay() + 6) % 7 * DAY);
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, q = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    L.push(at(Math.floor(q / 31), q % 31 + 1) - 2 * DAY);                            // Good Friday
    return FREE[y] = L.map(iso);
  }
  // how long the exchange is open on a day, in seconds: 0 on a day without trading, 3.5 hours on the short ones
  function length(d) {
    const k = new Date(noon(d)).getUTCDay(), md = d.slice(5), n = +d.slice(8), early = k > 0 && k < 5 && (md === "12-24" || md === "07-03") || md.startsWith("11") && k === 5 && n >= 23 && n <= 29;
    return k % 6 === 0 || holidays(+d.slice(0, 4)).includes(d) ? 0 : early ? 12600 : 23400;
  }
  // 9:30 in New York on a day, as a moment
  const NY = new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", hourCycle: "h23" }), nyDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
  const opens = d => Date.parse(d + "T09:30:00Z") + (12 - +NY.format(noon(d))) * 36e5;
  let kept = null;
  function next(now) {                                                               // { on: is it open, at: when that changes, from: since when (while open) }
    if (kept && now >= kept.asked && now < kept.at) return kept;
    for (let i = 0, d = nyDay.format(now); i < 12; i++, d = iso(noon(d) + DAY)) {
      const s = length(d), a = opens(d); if (!s) continue;
      if (now < a) return kept = { on: false, at: a, asked: now }; if (now < a + s * 1000) return kept = { on: true, at: a + s * 1000, from: a, asked: now };
    }
    return null;
  }
  const two = n => String(n).padStart(2, "0"), left = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600); return `${h >= 24 ? Math.floor(h / 24) + "d " : ""}${two(h % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
  const when = t => new Date(t).toLocaleString("en-GB", { timeZone: "Europe/Athens", weekday: "short", hour: "2-digit", minute: "2-digit" });
  const set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  function tick(now) {
    const E = document.querySelectorAll("[data-bell]"); if (!E.length) return; const t = typeof now === "number" ? now : Date.now(), n = next(t); if (!n) return;
    E.forEach(e => {
      if (e.children.length !== 3) e.innerHTML = "<span></span><b></b><small></small>";
      set(e.children[0], n.on ? "Closes in" : "Opens in"); set(e.children[1], left(n.at - t)); set(e.children[2], when(n.at));
      e.classList.toggle("on", n.on); e.classList.toggle("soon", n.at - t < 6e5);
    });
  }
  const API = { length, opens, next, left, tick };
  if (typeof module !== "undefined") module.exports = API; else { w.BELL = API; setInterval(() => { if (!document.hidden) tick(); }, 1000); document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); }); }
})(typeof window === "undefined" ? {} : window);
