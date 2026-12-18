"""Reads the career sites of large companies: Amazon, Eightfold sites and Oracle sites.

These are the same public lists their own search pages show. Each site's robots.txt is checked first,
requests are spaced out, and a company that refuses or asks to slow down is left alone for this run.
"""
import csv
import json
import re
import threading
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

from boards import UA, parse_dt, strip_html

LIST = Path(__file__).resolve().parent / "big.csv"
NEEDS_ACCOUNT = {"Amazon", "Google"}  # you have to sign in to apply; the other large sites may ask for it too
MAX_PAGES, MAX_DETAILS = 25, 40
LONGEST = 100  # seconds spent opening postings at one company; the rest wait for the next run
ONE_DAY = timedelta(days=1)


class Refused(Exception):
    """The site said no, or asked us to slow down."""


class Pace:
    """Spaces out requests to one service. One "slow down" or "no" stops that service for this run."""

    def __init__(self, gap, strikes=1):
        self.gap, self.next, self.lock, self.strikes, self.sent = gap, 0.0, threading.Lock(), strikes, 0

    def wait(self):
        with self.lock:
            if self.strikes <= 0:
                raise Refused("stopped after a refusal")
            at = max(time.time(), self.next)
            self.next, self.sent = at + self.gap, self.sent + 1
        time.sleep(max(0, at - time.time()))


PACES = {"oracle": Pace(0.34)}  # every Oracle site sits on the same service, so they share one limit
SLOW = {"www.google.com": 3.0}  # seconds between requests where one a second is too quick
LOCK = threading.Lock()


def pace_for(host):
    key = "oracle" if host.endswith("oraclecloud.com") else host
    with LOCK:
        return PACES.setdefault(key, Pace(SLOW.get(key, 1.0)))


def get(url, accept="application/json", timeout=20):
    pace = pace_for(urllib.parse.urlsplit(url).hostname)
    for attempt in range(2):
        pace.wait()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={**UA, "Accept": accept}), timeout=timeout) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:  # noqa: BLE001
            code = getattr(e, "code", 0)
            if code == 429:
                pace.strikes = 0
                raise Refused("asked us to slow down") from e
            if code in (401, 403):
                raise Refused(f"refused ({code})") from e
            if code in (400, 404, 410) or attempt:
                raise


def allowed(text, path):
    """Applies robots.txt the standard way (RFC 9309): the longest rule that matches the path wins."""
    groups, agents, in_rules = [], [], False
    for line in text.splitlines():
        key, _, value = line.split("#")[0].partition(":")
        key, value = key.strip().lower(), value.strip()
        if key == "user-agent":
            if in_rules or not agents:
                agents, in_rules = [], False
                groups.append((agents, []))
            agents.append(value.lower())
        elif key in ("allow", "disallow") and groups:
            in_rules = True
            if value:
                groups[-1][1].append((value, key == "allow"))
    best = (-1, True)
    for names, rules in groups:
        if "*" not in names:
            continue
        for rule, ok in rules:
            pattern = re.escape(rule).replace(r"\*", ".*")
            pattern = pattern[:-2] + "$" if pattern.endswith(r"\$") else pattern
            if re.match(pattern, path):
                best = max(best, (len(rule), ok))
    return best[1]


def rules_allow(url):
    """Raises Refused when robots.txt asks crawlers to stay out, or when it can't be read."""
    p = urllib.parse.urlsplit(url)
    try:
        text = get(f"{p.scheme}://{p.netloc}/robots.txt", accept="text/plain, */*")
    except Refused:
        raise
    except Exception as e:  # noqa: BLE001
        if getattr(e, "code", 0) in (404, 410):  # no rules at all
            return
        raise Refused(f"rules not readable: {type(e).__name__} {getattr(e, 'code', '')}") from e
    if re.match(r"\s*(<!doctype|<html)", text, re.I):
        raise Refused("rules not readable: a web page came back")
    if not allowed(text, (p.path or "/") + ("?" + p.query if p.query else "")):
        raise Refused("asks crawlers to stay out")


def day(text):
    """A date without a time, such as "December 16, 2026" or "2026-12-16". Counted from the start of that day."""
    text = re.sub(r"\s+", " ", text or "").strip()
    for f in ("%B %d, %Y", "%b %d, %Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(text, f).replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    return parse_dt(text)


# ---- Amazon ----------------------------------------------------------------
AMAZON_TEAMS = ("software-development", "machine-learning-science", "data-science", "business-intelligence", "hardware-development",
                "systems-quality-security-engineering", "operations-it-support-engineering", "solutions-architect", "research-science")


def amazon(_, want, cutoff, known):
    base, out = "https://www.amazon.jobs/en/search.json", []
    rules_allow(base)
    teams = "".join(f"&category%5B%5D={t}" for t in AMAZON_TEAMS)
    for page in range(MAX_PAGES):
        d = json.loads(get(f"{base}?normalized_country_code%5B%5D=USA{teams}&sort=recent&result_limit=100&offset={page * 100}", timeout=60))
        rows = d.get("jobs") or []
        dated = [(day(j.get("posted_date")), j) for j in rows]
        fresh = [(t, j) for t, j in dated if t and t + ONE_DAY > cutoff]
        for t, j in fresh:
            if not want(j.get("title") or "") or not j.get("job_path"):
                continue
            text = "\n".join(strip_html(j.get(k)) for k in ("description", "basic_qualifications", "preferred_qualifications"))
            out.append(dict(title=j["title"], location=j.get("normalized_location") or j.get("location") or "", posted=t,
                            link="https://www.amazon.jobs" + j["job_path"], pay="", desc=text))
        if len(rows) < 100 or not fresh:
            break
    return out


# ---- Eightfold career sites ------------------------------------------------
def longest_text(x, best=""):
    """The job description, wherever the site keeps it."""
    if isinstance(x, dict):
        for k, v in x.items():
            if isinstance(v, str) and "description" in k.lower() and len(v) > len(best):
                best = v
            elif isinstance(v, (dict, list)):
                best = longest_text(v, best)
    elif isinstance(x, list):
        for v in x:
            best = longest_text(v, best)
    return best


def pcsx(site, want, cutoff, known):
    host, domain = site.split("|")
    base, out, left = f"https://{host}", [], MAX_DETAILS
    rules_allow(base + "/api/pcsx/search")
    seen, start, began = set(), 0, time.time()
    for _ in range(MAX_PAGES):
        q = urllib.parse.urlencode(dict(domain=domain, query="", location="United States", start=start, sort_by="timestamp"))
        rows = (json.loads(get(f"{base}/api/pcsx/search?{q}")).get("data") or {}).get("positions") or []
        fresh = 0
        for j in rows:
            t = j.get("postedTs")
            t = datetime.fromtimestamp(t / 1000 if t > 1e11 else t, tz=timezone.utc) if t else None
            if not t or t < cutoff:
                continue
            fresh += 1
            if j.get("id") in seen or not want(j.get("name") or ""):
                continue
            seen.add(j.get("id"))
            link = urllib.parse.urljoin(base, j.get("positionUrl") or f"/careers/job/{j.get('id')}")
            loc = " / ".join(j.get("standardizedLocations") or j.get("locations") or [])
            if "remote" in str(j.get("workLocationOption") or "").lower():
                loc += " (Remote)"
            row = dict(title=j["name"], location=loc, posted=t, link=link, pay="", desc="")
            if link not in known and left > 0 and time.time() - began < LONGEST:
                left -= 1
                try:
                    q = urllib.parse.urlencode(dict(position_id=j.get("id"), domain=domain, hl="en"))
                    row["desc"] = strip_html(longest_text(json.loads(get(f"{base}/api/pcsx/position_details?{q}"))))
                except Refused:
                    raise
                except Exception:  # noqa: BLE001  the job still counts, its stamp says "Not checked yet"
                    pass
            out.append(row)
        start += len(rows)
        if not rows or not fresh:
            break
    return out


# ---- Oracle career sites ---------------------------------------------------
def oracle(site, want, cutoff, known):
    host, number = site.split("|")
    api, out, left = f"https://{host}/hcmRestApi/resources/latest/", [], 15
    rules_allow(api + "recruitingCEJobRequisitions")
    began = time.time()
    for page in range(6):
        d = json.loads(get(f"{api}recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations"
                           f"&finder=findReqs;siteNumber={number},limit=50,offset={page * 50},sortBy=POSTING_DATES_DESC"))
        rows = ((d.get("items") or [{}])[0]).get("requisitionList") or []
        fresh = 0
        for j in rows:
            t = day(j.get("PostedDate"))
            if not t or t + ONE_DAY <= cutoff:  # the list gives the day only; the exact time comes later
                continue
            fresh += 1
            extra = [x for x in j.get("secondaryLocations") or [] if isinstance(x, dict)]
            here = [j.get("PrimaryLocation") or ""] if j.get("PrimaryLocationCountry") in ("US", None) else []
            here += [x.get("Name") or "" for x in extra if x.get("CountryCode") == "US"]
            here = [x for x in here if x]
            if not here or not want(j.get("Title") or ""):
                continue
            link = f"https://{host}/hcmUI/CandidateExperience/en/sites/{number}/job/{j.get('Id')}"
            row = dict(title=j["Title"], location=" / ".join(here), posted=t, link=link, pay="", desc="")
            if link not in known and left > 0 and time.time() - began < LONGEST:
                left -= 1
                try:
                    x = json.loads(get(f"{api}recruitingCEJobRequisitionDetails?expand=all&onlyData=true"
                                       f"&finder=ById;Id=%22{j.get('Id')}%22,siteNumber={number}"))
                    x = (x.get("items") or [{}])[0]
                    row["desc"] = "\n".join(strip_html(x.get(k)) for k in ("ExternalDescriptionStr", "ExternalResponsibilitiesStr", "ExternalQualificationsStr")).strip()
                    exact = parse_dt(x.get("ExternalPostedStartDate"))
                    if exact and abs(exact - t) < timedelta(days=2):  # this one also has the time of day
                        row["posted"] = min(exact, datetime.now(timezone.utc))
                except Refused:
                    raise
                except Exception:  # noqa: BLE001
                    pass
            out.append(row)
        if len(rows) < 50 or not fresh:
            break
    return out


# ---- Google ----------------------------------------------------------------
GOOGLE_SEARCHES = ('"software engineer"', "engineer", "data", "machine learning", "intern")


def google(_, want, cutoff, known):
    """The newest 20 jobs of a few searches. Google's rules allow only the first page of results,
    so build_jobs.py also keeps the ones found in earlier runs until they are 72 hours old."""
    base, out, seen = "https://www.google.com/about/careers/applications/jobs/results/", [], set()
    for q in GOOGLE_SEARCHES:
        url = base + "?" + urllib.parse.urlencode(dict(location="United States", q=q, sort_by="date"), quote_via=urllib.parse.quote)
        if q == GOOGLE_SEARCHES[0]:
            rules_allow(url)
        page = get(url, accept="text/html", timeout=40)
        blocks = re.findall(r"AF_initDataCallback\(\{key: 'ds:\d+'.*?data:(.*?), sideChannel: \{\}\}\);", page, re.S)
        data = json.loads(max(blocks, key=len)) if blocks else []
        rows = data[0] if data and isinstance(data[0], list) else []
        if not rows:
            raise ValueError("no jobs found on the page")
        for j in rows:
            t = datetime.fromtimestamp(j[12][0], tz=timezone.utc)
            here = [x[0] for x in j[9] or [] if x and x[-1] == "US"]
            if j[0] in seen or t < cutoff or not here or not want(j[1] or ""):
                continue
            seen.add(j[0])
            slug = re.sub(r"[^a-z0-9]+", "-", j[1].lower()).strip("-")
            text = "\n".join(strip_html(j[i][1]) for i in (10, 3, 4, 19, 18) if i < len(j) and isinstance(j[i], list) and len(j[i]) > 1 and isinstance(j[i][1], str))
            out.append(dict(title=j[1], location=" / ".join(here), posted=t, link=f"{base}{j[0]}-{slug}", pay="", desc=text))
    return out


READERS = {"amazon": amazon, "pcsx": pcsx, "oracle": oracle, "google": google}


def load():
    with open(LIST, newline="", encoding="utf-8") as f:
        return [(r["Company"], r["System"].lower(), r["Site"]) for r in csv.DictReader(f)]


def portal(company, system):
    return {"amazon": "Amazon Jobs", "oracle": "Oracle"}.get(system) or f"{company} Careers"


def fetch(company, system, site, want, cutoff, known=()):
    """Jobs in the United States posted after `cutoff` whose title passes `want`.

    `known` holds links whose posting we already read in an earlier run, so it isn't opened again.
    """
    return READERS[system](site, want, cutoff, known)
