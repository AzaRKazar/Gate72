"""Test run: builds the list as usual, and notes what each large company's site answered. Nothing is published."""
import collections, json, time, urllib.parse
import big, build_jobs as b

raw, per, real_get, real_fetch = {}, {}, big.get, big.fetch

def get(url, accept="application/json", timeout=30):
    p = urllib.parse.urlsplit(url)
    key = ("oracle" if "oraclecloud" in p.netloc else p.netloc) + " " + p.path.split("/")[-1]
    try:
        text = real_get(url, accept, timeout)
    except Exception as e:
        raw.setdefault(key + " ERROR", [url, f"{type(e).__name__} {e}"])
        raise
    if key not in raw or len(raw[key][1]) < 900:
        raw[key] = [url, text[:30000]]
    return text

def fetch(company, system, site, want, cutoff, known=()):
    t = time.time()
    try:
        rows = real_fetch(company, system, site, want, cutoff, known)
        per[f"{company} {site}"] = [len(rows), sum(1 for r in rows if r["desc"]), round(time.time() - t)]
        return rows
    except Exception as e:
        per[f"{company} {site}"] = f"{type(e).__name__} {e} {getattr(e, 'code', '')}"
        raise

big.get, big.fetch = get, fetch
t0 = time.time()
b.main()
jobs = json.load(open("jobs.json", encoding="utf-8"))
print(round(time.time() - t0), "seconds;", len(jobs["jobs"]), "jobs;", sum(1 for j in jobs["jobs"] if j.get("g")), "from large companies")
for k, v in sorted(per.items()):
    print(k, v)
print(collections.Counter(j["c"] for j in jobs["jobs"] if j.get("g")).most_common(40))
json.dump(dict(per=per, raw=raw, secs=time.time() - t0, sent={k: p.sent for k, p in big.PACES.items()}, jobs=jobs), open("out.json", "w"), ensure_ascii=False)

# Which Greenhouse board belongs to each of these companies? Follow one public link, then ask the board for its own name.
import csv, re, urllib.request
import boards as bd
slugs = {}
for r in csv.DictReader(open("slugs.csv", encoding="utf-8")):
    found, end = [], ""
    if r["Link"]:
        try:
            with urllib.request.urlopen(urllib.request.Request(r["Link"], headers=bd.UA), timeout=20) as x:
                end = x.geturl()
        except Exception as e:
            end = f"{type(e).__name__} {getattr(e, 'url', '') or ''}"
    m = re.search(r"greenhouse\.io/(?:embed/job_app\?for=)?([\w-]+)", end)
    for s in dict.fromkeys(([m[1]] if m else []) + r["Guesses"].split(";")):
        try:
            found.append([s, bd.get_json(f"https://boards-api.greenhouse.io/v1/boards/{s}", retries=0).get("name")])
        except Exception as e:
            found.append([s, f"no ({getattr(e, 'code', type(e).__name__)})"])
        time.sleep(0.3)
    slugs[r["Company"]] = dict(end=end, found=found)
    print(r["Company"], end[:100], found)
o = json.load(open("out.json", encoding="utf-8")); o["slugs"] = slugs
json.dump(o, open("out.json", "w", encoding="utf-8"), ensure_ascii=False)
