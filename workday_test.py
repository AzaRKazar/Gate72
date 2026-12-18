"""Test run: Google's first results pages only. Nothing is published."""
import json, time
from datetime import datetime, timedelta, timezone
import big, build_jobs as b

t = time.time()
try:
    rows = b.big_jobs(("Google", "google", "google.com"), datetime.now(timezone.utc) - timedelta(hours=72), {})
    note = f"{len(rows)} jobs"
except Exception as e:
    rows, note = [], f"{type(e).__name__} {e}"
print(note, round(time.time() - t), "seconds")
json.dump(dict(note=note, rows=rows, sent={k: p.sent for k, p in big.PACES.items()}), open("out.json", "w"), ensure_ascii=False)
