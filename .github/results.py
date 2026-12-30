# The days on which companies publish their results, public calendar of the Nasdaq exchange, today and the next 30 days. Used by Helios and Pythia.
# days: { day: [companies] }; when: { day: { company: "pre" (before the opening) or "after" (after the close) } }, only where the calendar says so.
import datetime, json, re, sys, time, urllib.request
out, when, today = {}, {}, datetime.date.today()
for i in range(31):
    d = today + datetime.timedelta(days=i)
    if d.weekday() > 4: continue
    for attempt in range(3):
        try:
            q = urllib.request.Request(f"https://api.nasdaq.com/api/calendar/earnings?date={d}", headers={"User-Agent": "Mozilla/5.0 (compatible; results-calendar/1.0)", "Accept": "application/json"})
            rows = ((json.load(urllib.request.urlopen(q, timeout=25)).get("data") or {}).get("rows")) or []
            out[str(d)] = sorted({r["symbol"].strip().replace("/", ".") for r in rows if r.get("symbol")})
            w = {r["symbol"].strip().replace("/", "."): "pre" if "pre-market" in str(r.get("time")) else "after" for r in rows if r.get("symbol") and re.search("pre-market|after-hours", str(r.get("time")))}
            if w: when[str(d)] = dict(sorted(w.items()))
            time.sleep(.5); break
        except Exception as e:
            print(d, attempt, type(e).__name__, e, flush=True); time.sleep(4)
print({d: len(v) for d, v in out.items()})
if not any(out.values()): sys.exit("no dates received: the old file stays")
json.dump({"at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="minutes"), "days": out, "when": when}, open("results.json", "w"), separators=(",", ":"))
