import csv, json, collections as C, random, time
from concurrent.futures import ThreadPoolExecutor, as_completed
import workday as w, build_jobs as b
BUDGET = 20 * 60
want = lambda t: bool(b.TECH.search(t) and not b.NOT_TECH.search(t))
sites = [(r["Company"], r["Site"]) for r in csv.DictReader(open("workday.csv", encoding="utf-8"))]
random.Random(7).shuffle(sites)  # a fair mix, in case the run stops early
t0 = time.time(); res, err, per = [], C.Counter(), {}
def one(s):
    if time.time() - t0 > BUDGET:
        raise w.Busy("out of time")
    return w.fetch(s, want)
with ThreadPoolExecutor(max_workers=4) as ex:
    f = {ex.submit(one, s): (n, s) for n, s in sites}
    for x in as_completed(f):
        n, s = f[x]
        try:
            rows = x.result()
        except Exception as e:
            why = str(e) if isinstance(e, (PermissionError, w.Busy)) else f"{type(e).__name__} {getattr(e, 'code', '')}"
            err[why] += 1; per[s] = why; continue
        per[s] = len(rows)
        for j in rows:
            res.append(dict(j, posted=j["posted"].isoformat(), company=n, site=s, desc=j["desc"][:6000]))
info = dict(requests=w.PACE.sent, warnings=w.PACE.log, gap=w.PACE.gap)
print(len(sites), "sites", len(res), "jobs", err, round(time.time() - t0), "s", info)
json.dump(dict(per=per, err=err, secs=time.time() - t0, info=info, jobs=res), open("out.json", "w"), ensure_ascii=False)
