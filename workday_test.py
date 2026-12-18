"""Test run: Microsoft and Qualcomm only, one request every ten seconds. Nothing is published."""
import json, time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import big, build_jobs as b

cutoff = datetime.now(timezone.utc) - timedelta(hours=72)

def one(s):
    t = time.time()
    try:
        rows = b.big_jobs(s, cutoff, {})
        return s[0], len(rows), sum(1 for r in rows if r["full"]), round(time.time() - t), rows
    except Exception as e:
        return s[0], f"{type(e).__name__} {e}", 0, round(time.time() - t), []

with ThreadPoolExecutor(2) as ex:
    out = list(ex.map(one, [("Microsoft", "pcsx", "apply.careers.microsoft.com|microsoft.com"), ("Qualcomm", "pcsx", "qualcomm.eightfold.ai|qualcomm.com")]))
for o in out:
    print(o[:4])
json.dump(dict(out=out, sent={k: p.sent for k, p in big.PACES.items()}), open("out.json", "w"), ensure_ascii=False)
