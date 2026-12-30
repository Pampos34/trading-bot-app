# The days on which companies publish their results, for the Solar page: public calendar of the Nasdaq exchange, today and the next 9 days.
import datetime, json, sys, time, urllib.request
out, today = {}, datetime.date.today()
for i in range(10):
    d = today + datetime.timedelta(days=i)
    if d.weekday() > 4: continue
    for attempt in range(3):
        try:
            q = urllib.request.Request(f"https://api.nasdaq.com/api/calendar/earnings?date={d}", headers={"User-Agent": "Mozilla/5.0 (compatible; results-calendar/1.0)", "Accept": "application/json"})
            rows = ((json.load(urllib.request.urlopen(q, timeout=25)).get("data") or {}).get("rows")) or []
            out[str(d)] = sorted({r["symbol"].strip().replace("/", ".") for r in rows if r.get("symbol")}); break
        except Exception as e:
            print(d, attempt, type(e).__name__, e, flush=True); time.sleep(4)
print({d: len(v) for d, v in out.items()})
if not any(out.values()): sys.exit("no dates received: the old file stays")
json.dump({"at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="minutes"), "days": out}, open("results.json", "w"), separators=(",", ":"))
