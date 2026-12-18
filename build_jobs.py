"""Builds jobs.json for Gate 72: US tech jobs posted in the last 72 hours.

Company job boards only. Labels come from fixed word rules, so they can be wrong.
"""
import html
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from pathlib import Path

import big
import boards as d
from industry import from_name

HERE = Path(__file__).resolve().parent
HOURS = 72

# Title rules: tech roles in any industry, plus internships.
TECH = re.compile(r"software|developer|programmer|\bswe\b|\bsdet\b|\bsre\b|full[- ]?stack|front-?end|back-?end|\bapi engineer|"
                  r"android|\bios\b|mobile engineer|web engineer|data (engineer|scien|analy|platform|infra)|data \w+ engineer|analytics engineer|"
                  r"(business|product|systems?|security|bi|reporting|operations|quantitative|programmer) analyst|business intelligence|"
                  r"machine learning|\bml\b|\bai\b.*(engineer|scientist|research|developer)|(engineer|scientist|research).*\bai\b|\bllm|"
                  r"applied scientist|research (engineer|scientist)|technical staff|robotics|autonomy|perception|"
                  r"cloud .*engineer|devops|devsecops|site reliability|platform engineer|infrastructure engineer|production engineer|"
                  r"network.* engineer|systems? (engineer|administrator)|database|security (\w+ )?(engineer|analyst|administrator|researcher)|"
                  r"cyber|vulnerability|penetration|threat|\bqa\b|quality assurance engineer|test automation|automation engineer|"
                  r"embedded|firmware|fpga|\basic\b|hardware engineer|electrical engineer|silicon|digital design|"
                  r"\bit (support|engineer|analyst|admin\w*|specialist)|technical support|support engineer|help ?desk|"
                  r"(forward deployed|solutions?|implementation|integration|deployment|sales) engineer|product engineer|founding engineer|"
                  r"release engineer|build engineer|security engineer|quantitative (developer|researcher)", re.I)
NOT_TECH = re.compile(r"\bstaff\b(?<!technical staff)|principal|manager|director|head of|\bvp\b|vice president|\blead\b|leader|chief|architect\b|"
                      r"recruit|talent|counsel|legal|account (exec|manager)|marketing|payroll|accountant|financial analyst|finance analyst|"
                      r"technician|mechanical|civil|structural|construction|nuclear|chemical|manufactur|propulsion|thermal|geotechnical|"
                      r"supply chain|supplier|inventory|facility|facilities|physical security|protective|security officer|security guard|"
                      r"(?<!business )intelligence analyst|policy|partnership|exam developer|business development|curriculum|teamcenter|"
                      r"evaluator|musicolog|system safety|electrical safety|\bplant\b|working student|avionics|\bL[6-9]\b|\biv\b|fellow", re.I)
KINDS = [  # the first match wins, so the more specific kinds come first
    ("Security", r"security|cyber|detection|threat|vulnerability|penetration"),
    ("QA and testing", r"\bqa\b|quality assurance|test|sdet"),
    ("Hardware and embedded", r"embedded|firmware|fpga|\basic\b|hardware|electrical|silicon|digital design|robotics|autonomy|controls"),
    ("AI and machine learning", r"\bai\b|\bml\b|machine learning|\bllm|agent|applied scientist|research (engineer|scientist)|perception|inference|generative"),
    ("Data science and analytics", r"data scien|analyst|analytics|\bbi\b|business intelligence|quantitative"),
    ("Data engineering", r"\bdata\b|database|etl"),
    ("Customer and solutions engineering", r"forward deployed|solutions? engineer|implementation|integration engineer|deployment|sales engineer|deployed engineer"),
    ("IT and support", r"\bit\b|support|help ?desk|administrator"),
    ("Cloud, DevOps and SRE", r"infrastructure|devops|devsecops|\bsre\b|site reliability|platform|cloud|network|systems? engineer|production engineer|release|build"),
    ("Mobile", r"android|\bios\b|mobile"),
    ("Frontend", r"front-?end|\bui\b|\bweb\b"),
    ("Backend", r"back-?end|\bapi\b|distributed"),
    ("Full stack", r"full[- ]?stack"),
]
INTERN = re.compile(r"\bintern(ship)?s?\b|co-?op\b", re.I)
# Programming languages and tools, matched on the posting text. Short names need code-like context.
LANGS = {"Python": r"\bpython\b", "Java": r"\bjava\b(?!\s?script)", "JavaScript": r"\bjavascript\b|\bES6\b", "TypeScript": r"\btypescript\b",
         "C++": r"\bC\+\+|\bC/C\+\+", "C": r"(?-i:\bC(?=\s?(?:,|/|and\b|or\b)\s?(?:C\+\+|Rust|Python|Java|Go|assembly))|\bC/C\+\+|embedded C\b)",
         "C#": r"\bC#|\bC sharp\b", "Go": r"\bgolang\b|(?-i:\bin Go\b(?!-| to)|\(Go (?:is|and|or)\b|stack is Go\b)|(?-i:\bGo\b(?=\s?(?:,|/|\)|or\b|and\b)\s?(?:or |and )?(?:C\+\+|C#|Java|Python|Rust|Ruby|Type|Node|Kotlin|Scala|PHP|similar))|(?:Python|Java|Rust|C\+\+|Ruby|Kotlin|Scala|TypeScript|Node\.js)(?:,? (?:or|and)|,|/)\s?Go\b)",
         "Rust": r"(?-i:\bRust\b)", "SQL": r"\b(postgre|my|t-?)?sql\b", "R": r"(?-i:(?:Python|SQL|SAS|Matlab|MATLAB)(?:,? (?:or|and)|,|/)\s?R\b(?!&)|\bR(?:,| or| and|/)\s?(?:Python|SQL|SAS))",
         "Scala": r"(?-i:\bScala\b)", "Kotlin": r"\bkotlin\b", "Swift": r"(?-i:\bSwift(UI)?\b)", "Ruby": r"\bruby\b", "PHP": r"\bphp\b",
         "Bash": r"\bbash\b|shell script", "MATLAB": r"\bmatlab\b", "Verilog": r"\b(system)?verilog\b|\bvhdl\b"}
TOOLS = {"React": r"(?-i:\bReact(?:\.?js| Native)?\b)", "Node.js": r"\bnode\.?js\b", "Angular": r"\bangular\b", "Vue": r"\bvue(\.?js)?\b", "Next.js": r"\bnext\.?js\b",
         ".NET": r"(?<![a-z])\.net\b", "Spring": r"\bspring ?boot\b|(?-i:\bSpring (?:Framework|MVC|Cloud)\b)", "Django": r"\bdjango\b", "FastAPI": r"\bfastapi\b", "GraphQL": r"\bgraphql\b", "gRPC": r"\bgrpc\b",
         "AWS": r"\baws\b|amazon web services", "Azure": r"\bazure\b", "Google Cloud": r"\bgcp\b|google cloud", "Kubernetes": r"\bkubernetes\b|\bk8s\b", "Docker": r"\bdocker\b", "Terraform": r"\bterraform\b",
         "Linux": r"\blinux\b", "Spark": r"(?-i:\b(?:Apache |Py)?Spark\b(?! (?:innovation|joy)))", "Kafka": r"\bkafka\b", "Airflow": r"\bairflow\b", "dbt": r"(?-i:\bdbt\b)", "Snowflake": r"\bsnowflake\b", "Databricks": r"\bdatabricks\b", "BigQuery": r"\bbigquery\b",
         "PostgreSQL": r"\bpostgres(ql)?\b", "MySQL": r"\bmysql\b", "MongoDB": r"\bmongo(db)?\b", "Redis": r"\bredis\b", "Elasticsearch": r"\belastic ?search\b",
         "PyTorch": r"\bpytorch\b", "TensorFlow": r"\btensorflow\b", "LLMs": r"\bllms?\b|large language model", "Tableau": r"\btableau\b", "Power BI": r"\bpower ?bi\b", "Looker": r"\blooker\b",
         "Datadog": r"\bdatadog\b", "Grafana": r"\bgrafana\b", "Prometheus": r"(?-i:\bPrometheus\b)", "ROS": r"(?-i:\bROS ?2?\b)", "CUDA": r"\bcuda\b"}
LANGS = {k: re.compile(v, re.I) for k, v in LANGS.items()}
TOOLS = {k: re.compile(v, re.I) for k, v in TOOLS.items()}
NAMES = dict(zip("Alabama Alaska Arizona Arkansas California Colorado Connecticut Delaware Florida Georgia Hawaii Idaho Illinois Indiana Iowa Kansas Kentucky Louisiana Maine Maryland Massachusetts Michigan Minnesota Mississippi Missouri Montana Nebraska Nevada New_Hampshire New_Jersey New_Mexico New_York North_Carolina North_Dakota Ohio Oklahoma Oregon Pennsylvania Rhode_Island South_Carolina South_Dakota Tennessee Texas Utah Vermont Virginia Washington West_Virginia Wisconsin Wyoming".replace("_", "~").split(),
                 "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split()))
NAMES = {k.replace("~", " "): v for k, v in NAMES.items()}
CITIES = {"San Francisco": "CA", "Bay Area": "CA", "Los Angeles": "CA", "San Diego": "CA", "San Jose": "CA", "Santa Clara": "CA", "Sunnyvale": "CA", "Mountain View": "CA", "Palo Alto": "CA", "Menlo Park": "CA", "Redwood City": "CA",
          "New York": "NY", "NYC": "NY", "Brooklyn": "NY", "Seattle": "WA", "Bellevue": "WA", "Redmond": "WA", "Mercer Island": "WA", "Austin": "TX", "Dallas": "TX", "Houston": "TX", "Boston": "MA", "Chicago": "IL", "Denver": "CO", "Atlanta": "GA", "Washington DC": "DC", "Philadelphia": "PA", "Pittsburgh": "PA", "Bentonville": "AR"}

EARLY = re.compile(r"new ?grad|university grad|early career|entry[- ]level|junior|\bjr\b|graduate\b|associate\b|"
                   r"\b(engineer|developer|scientist|analyst),? (i|1)\b", re.I)
SENIOR = re.compile(r"senior|\bsr\b|\b(iii|lll|iv|3)\b|\bL5\b", re.I)
YEARS = re.compile(r"(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|—|to)\s*\d{1,2}\s*\+?)?\s*(?:years|yrs)\b(?=[^.\n]{0,90}"
                   r"(?:experience|building|working|developing|software|engineering|industry|professional))", re.I)

# What a posting says about work authorization. Each label only means the posting mentions it.
AUTH = [
    ("citizen", re.compile(r"must be (an? )?(u\.?s\.?|united states|american) citizen(?!s? (or|and))|"
                           r"(u\.?s\.?|united states) citizenship( is|:)? (required|mandatory|necessary)|"
                           r"requires? (u\.?s\.?|united states) citizenship|(u\.?s\.?) citizens? only", re.I)),
    ("status", re.compile(r"citizenship or permanent residen|(u\.?s\.?) citizens? or (lawful )?permanent|"
                          r"must be (an? )?u\.?s\.? person|must be able to [^.\n]{0,60}u\.?s\.? person", re.I)),
    ("clearance", re.compile(r"(security|secret|top[- ]secret)\s+clearance|\bts\s*/\s*sci\b|clearance (is )?required", re.I)),
    ("export", re.compile(r"\bitar\b|export[- ]control|export administration regulations|international traffic in arms", re.I)),
    ("nosponsor", re.compile(r"(not|unable to|cannot|can't|don't|won't)\b[^.\n]{0,50}\b(sponsor|sponsorship)\b|"
                             r"without[^.\n]{0,40}sponsorship|no (visa )?sponsorship|"
                             r"sponsorship[^.\n]{0,40}\bnot\b[^.\n]{0,15}(available|offered|provided|possible|supported)|"
                             r"not be able to [^.\n]{0,200}(h-?1b|visa|sponsorship)", re.I)),
    ("sponsor", re.compile(r"(visa |immigration )?sponsorship (is |may be )?available|"
                           r"we (do |will |can |are able to )?sponsor (work |employment |h-?1b |us )*(visas?|h-?1b)\b"
                           r"|(offer|provide)s? (visa|immigration|h-?1b) sponsorship|(?<!not )able to sponsor (work |employment |h-?1b |us )*(visas?|h-?1b)", re.I)),
]


def labels(text):
    text = re.sub(r"\bU\.\s?S\.", "US", text or "")  # the dots would end the sentence for the rules above
    found = [k for k, rx in AUTH if rx.search(text)]
    if "nosponsor" in found and "sponsor" in found:
        found.remove("sponsor")
    return found


def level(title, text):
    """early / mid / unknown, plus the smallest number of years the posting asks for."""
    if INTERN.search(title):
        return "intern", None
    found = list(YEARS.finditer(text or ""))
    nums = [int(m.group(1)) for m in found if int(m.group(1)) <= 15
            and not re.match(r"[^.\n]{0,40}\bfor ph\.?ds?", text[m.end():], re.I)]
    years = nums[0] if nums else None
    if EARLY.search(title) and not SENIOR.search(title):
        return "early", years
    if SENIOR.search(title):
        return "mid", years
    if years is None:  # years given only for PhDs: not an entry-level ask
        return ("mid" if found else "unknown"), None
    return ("early" if years <= 2 else "mid"), years


def places(loc):
    out = []
    for seg in re.split(r"\s*(?:;|\||\s/\s)\s*", html.unescape(loc or "")):
        s = re.sub(r",?\s*(United States( of America)?|USA|US)$", "", seg.strip()).strip(" ,-")
        s = re.sub(r"\s+in$", "", s)
        s = s or ("United States" if seg.strip() else "")
        if s and s.lower() not in [x.lower() for x in out]:
            out.append(s)
    return out


def states(loc):
    out = set()
    for seg in re.split(r"\s*(?:;|\||\s/\s)\s*", loc or ""):
        hit = set(re.findall(r"(?:,\s*|\bUS-|\bRemote\s*[-,]\s*)(%s)\b" % "|".join(d.STATES), seg))
        hit |= {v for k, v in NAMES.items() if re.search(r"(?:,\s*|^|- )%s\b(?! city| dc|,? d\.?c)" % k, seg, re.I) and not (k in ("Washington", "New York") and re.search(r"district of columbia|\bDC\b", seg, re.I))}
        if re.search(r"district of columbia|washington,? d\.?c", seg, re.I):
            hit = {"DC"}
        out |= hit or {v for k, v in CITIES.items() if re.search(r"\b%s\b" % k, seg, re.I)}
    full = {v: k for k, v in NAMES.items()}
    return sorted(full.get(x, "Washington, DC") for x in out)


def workstyle(loc, title):
    s = (loc or "") + " " + title
    out = [n for n, rx in (("Remote", r"remote"), ("Hybrid", r"hybrid")) if re.search(rx, s, re.I)]
    return out or ([] if not loc else ["Not stated"])


def portal(ats):
    return {"greenhouse": "Greenhouse", "ashby": "Ashby", "lever": "Lever", "lever-eu": "Lever", "workable": "Workable",
            "smartrecruiters": "SmartRecruiters", "recruitee": "Recruitee"}.get(ats, "")


def portal_of(link):
    for n, rx in (("Greenhouse", r"greenhouse\.io|grnh\.se|gh_jid|coreweave\.com"), ("Ashby", r"ashbyhq"), ("Lever", r"lever\.co"),
                  ("Workable", r"workable\.com"), ("SmartRecruiters", r"smartrecruiters"), ("Recruitee", r"recruitee")):
        if re.search(rx, link):
            return n
    return ""


def company_info():
    """Industry and size, labelled in companies.csv. Blank means not known."""
    return {d.norm(x["Company"]): (x["Industry"], x["Size"]) for x in d.read_csv(HERE / "companies.csv")}


INFO = company_info()


def top_pay(pay):
    n = [int(x) for x in re.findall(r"\$(\d{2,3})K", pay or "")]
    return max(n) if n and "CA$" not in pay else None


FULL_STATE = re.compile(r",\s*(%s)\b" % "|".join(NAMES), re.I)
NOT_US = re.compile(r"\bindia\b|bengaluru|bangalore|hyderabad|mumbai|\bpune\b|chennai|noida|gurgaon|gurugram|canada|toronto|vancouver, (bc|british)|montreal|"
                    r"\buk\b|united kingdom|london|ireland|dublin, ie|germany|france|poland|israel|singapore|australia|japan|mexico|brazil|"
                    r"philippines|montréal|(?-i:, [A-Z]{2}, (?!US\b)[A-Z]{2}$)", re.I)
SAYS_US = re.compile(r"\b(US|USA|U\.S\.)(\b|$)")


def in_us(loc):
    if re.search(r",\s*DE\b", loc) and not re.search(r"wilmington|newark|dover|delaware", loc, re.I):
        loc = re.sub(r"[^;|]*,\s*DE\b[^;|]*", "", loc)
    segs = [s for s in re.split(r"\s*(?:;|\||\s/\s)\s*", loc) if s.strip()]
    segs = [s for s in segs if SAYS_US.search(s) or "united states" in s.lower() or not NOT_US.search(s)]
    return any((d.US_WORDS.search(s) or d.STATE_RE.search(s) or FULL_STATE.search(s) or s.strip().lower() == "remote") for s in segs)


# Postings that sell a course instead of offering a job
SELLS = re.compile(r"training (and|&) placement|placement (assistance|guarantee|program)|bench sales|(training|enrollment|enrolment) fee|"
                   r"(opt|cpt)[^.\n]{0,40}(training program|bootcamp)", re.I)


def make(company, title, loc, pay, posted, link, text, phrase="", ats="", via="", account=False):
    title = re.sub(r"\s+", " ", html.unescape(title)).strip()
    if not TECH.search(title) or NOT_TECH.search(title):
        return None
    if loc is not None and not in_us(loc):
        return None
    if SELLS.search(text or ""):
        return None
    kind = next((n for n, rx in KINDS if re.search(rx, title, re.I)), "Software engineering")
    blob = title + "\n" + (text or "")
    own = d.norm(company)
    ind, size = INFO.get(own, ("", ""))
    ind = ind or from_name(company)
    lv, yrs = level(title, text)
    return dict(c=company.strip(), t=title, p=places(loc or ""), pay="" if pay == "Not listed" else (pay or ""),
                at=posted.strftime("%Y-%m-%dT%H:%MZ") if posted else "", u=link, k=kind, lv=lv, y=yrs,
                a=labels((text or "") + "\n" + phrase), read=bool(text) or bool(phrase),
                l=[k for k, rx in LANGS.items() if rx.search(blob)], x=[k for k, rx in TOOLS.items() if rx.search(blob) and d.norm(k) != own],
                s=states(loc), w=workstyle(loc, title), f=via or portal(ats) or portal_of(link), i=ind, z=size, m=top_pay(pay), full=bool(text), n=account)


def merge(jobs):
    """One row per company and title; keeps every city and the newest date."""
    seen = {}
    for j in jobs:
        k = (d.norm(j["c"]), d.norm(j["t"]))
        if k not in seen:
            seen[k] = j
            continue
        o = seen[k]
        o["p"] += [x for x in j["p"] if x not in o["p"]]
        o["a"] += [x for x in j["a"] if x not in o["a"]]
        for k in ("s", "w", "l", "x"):
            o[k] += [x for x in j[k] if x not in o[k]]
        o["at"] = max(o["at"], j["at"])
    for j in seen.values():
        if len(j["w"]) > 1 and "Not stated" in j["w"]:
            j["w"].remove("Not stated")
    return sorted(seen.values(), key=lambda j: j["at"], reverse=True)


PREVIOUS = "https://raw.githubusercontent.com/AzaRKazar/three-day-jobs/data/jobs.json"


def already_read():
    """Jobs from the last run whose posting was read, by link. Their pages are not opened again."""
    try:
        with urllib.request.urlopen(urllib.request.Request(PREVIOUS, headers=d.UA), timeout=30) as r:
            return {j["u"]: j for j in json.load(r)["jobs"] if j.get("full") and j.get("g")}
    except Exception:  # noqa: BLE001  no earlier list: read everything
        return {}


def want(title):
    return bool(TECH.search(title) and not NOT_TECH.search(title))


def big_jobs(site, cutoff, old):
    company, system, where = site
    out = []
    for j in big.fetch(company, system, where, want, cutoff, old):
        r = make(company, j["title"], j["location"], j["pay"], j["posted"], j["link"], j["desc"],
                 via=big.portal(company, system), account=1 if company in big.NEEDS_ACCOUNT else 2)
        if not r:
            continue
        if not j["desc"] and j["link"] in old:  # keep what we learned when we read the posting
            o = old[j["link"]]
            r.update({k: o.get(k, r[k]) for k in ("lv", "y", "at")}, a=o.get("a", []), l=o.get("l", []), x=o.get("x", []), read=True, full=True)
        if r["at"] >= cutoff.strftime("%Y-%m-%dT%H:%MZ"):
            out.append(dict(r, g=True))  # g: from a large company's own site
    if system == "google":  # its page shows only the newest, so keep what earlier runs found
        have, since = {r["u"] for r in out}, cutoff.strftime("%Y-%m-%dT%H:%MZ")
        for o in old.values():
            if o["c"] == company and o["u"] not in have and o["at"] >= since:
                out.append({**dict(p=[], a=[], l=[], x=[], s=[], w=[], y=None, m=None, pay="", i="", z="", read=True), **json.loads(json.dumps(o))})
    return out


def live():
    now = datetime.now(timezone.utc)
    cutoff, jobs, errors = now - timedelta(hours=HOURS), [], 0
    comps = d.load_companies(True)
    sites, old, refused = big.load(), already_read(), []
    with ThreadPoolExecutor(max_workers=20) as ex, ThreadPoolExecutor(max_workers=10) as ex2:
        more = {ex2.submit(big_jobs, s, cutoff, old): s for s in sites}
        futs = {ex.submit(d.FETCHERS[a], s): (n, a) for n, a, s in comps}
        for f in as_completed(futs):
            try:
                rows = f.result()
            except Exception:  # noqa: BLE001  one broken board must not stop the rest
                errors += 1
                continue
            for j in rows:
                if j["posted"] and j["posted"] >= cutoff:
                    r = make(futs[f][0], j["title"], j["location"], j["pay"], j["posted"].astimezone(timezone.utc),
                             j["link"], j.get("desc", ""), ats=futs[f][1])
                    if r:
                        jobs.append(r)
        for f in as_completed(more):
            try:
                jobs += f.result()
            except Exception as e:  # noqa: BLE001
                refused.append(f"{more[f][0]}: {type(e).__name__} {e}"[:120])
    print(f"{errors} boards closed or not answering")
    print(f"{len(refused)} of {len(sites)} large career sites left out", *sorted(refused), sep="\n  ")
    if errors > len(comps) / 2:
        sys.exit(f"{errors} of {len(comps)} boards failed; keeping the previous jobs.json")
    return merge(jobs), now, len(comps) + len(sites) - len(refused), False


def small(j):
    """Leaves out empty values so the file downloads faster."""
    return {k: v for k, v in j.items() if v not in ("", None, []) and v is not False}


def main():
    jobs, when, comps, _ = live()
    if len(jobs) < 20:
        sys.exit(f"Only {len(jobs)} jobs found, which looks wrong; keeping the previous list")
    out = dict(updated=when.strftime("%Y-%m-%dT%H:%MZ"), companies=comps, jobs=[small(j) for j in jobs])
    (HERE / "jobs.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    read = sum(1 for j in jobs if j["full"])
    print(f"{len(jobs)} jobs from {comps} company boards; {read} with full text -> jobs.json")


if __name__ == "__main__":
    main()
