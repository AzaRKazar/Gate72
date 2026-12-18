"""Reads public company job boards (Greenhouse, Ashby, Lever, Workable, SmartRecruiters, Recruitee)."""
import csv
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

BOARDS = Path(__file__).resolve().parent / "boards.csv"
UA = {"User-Agent": "Mozilla/5.0 (Gate 72; free student job list; github.com/AzaRKazar/three-day-jobs)"}

STATES = ("AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT "
          "NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC").split()
STATE_RE = re.compile(r",\s*(?:%s)\b(?!\s*,\s*[A-Z]{2}\b)" % "|".join(STATES))
US_WORDS = re.compile(
    r"united states|\busa\b|\bus\b|u\.s\.|new york|\bnyc\b|san francisco|\bsf\b|seattle|"
    r"austin|boston|chicago|los angeles|palo alto|mountain view|menlo park|san jose|"
    r"sunnyvale|bellevue|denver|atlanta|washington|california|texas|new jersey|"
    r"massachusetts|virginia|colorado|florida|georgia, united|bay area|silicon valley|"
    r"north america|\bamericas\b|nationwide|anywhere in (the )?us|brooklyn|manhattan|"
    r"pittsburgh|philadelphia|miami|dallas|houston|san diego|portland|minneapolis|detroit|"
    r"raleigh|nashville|salt lake|phoenix|jersey city|redmond|cupertino|redwood city|"
    r"san mateo|santa clara|irvine|st\.? louis|kansas city|columbus|charlotte|baltimore", re.I)


def get_json(url, timeout=25, retries=2):
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        except Exception as e:  # noqa: BLE001
            if attempt == retries or getattr(e, "code", 0) in (401, 403, 404, 410):  # closed board: no retry
                raise
            time.sleep(1.5 * (attempt + 1))


def parse_dt(s):
    if not s:
        return None
    try:
        if isinstance(s, (int, float)):
            return datetime.fromtimestamp(s / 1000, tz=timezone.utc)
        s = s.replace("Z", "+00:00")
        d = datetime.fromisoformat(s)
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except Exception:  # noqa: BLE001
        return None


def money(lo, hi, cur="USD"):
    if lo and hi:
        return f"${int(lo)//1000}K-${int(hi)//1000}K"
    return ""


def strip_html(t):
    t = html.unescape(t or "")
    t = re.sub(r"(?i)<br\s*/?>|</p>|</li>|</h\d>", "\n", t)
    t = re.sub(r"<[^>]+>", "", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


# ---- ATS fetchers: each returns list of dicts with the same keys -----------
def fetch_greenhouse(slug):
    d = get_json(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true")
    out = []
    for j in d.get("jobs", []):
        pay = ""
        for p in j.get("pay_input_ranges", []) or []:
            pay = money(p.get("min_cents", 0) / 100, p.get("max_cents", 0) / 100)
            break
        out.append(dict(
            title=j.get("title", ""),
            location=(j.get("location") or {}).get("name", ""),
            posted=parse_dt(j.get("first_published") or j.get("updated_at")),
            link=j.get("absolute_url", ""),
            job_id=str(j.get("id", "")),
            pay=pay,
            desc=strip_html(j.get("content", "")),
        ))
    return out


def fetch_ashby(slug):
    d = get_json(f"https://api.ashbyhq.com/posting-api/job-board/{urllib.parse.quote(slug)}?includeCompensation=true")
    out = []
    for j in d.get("jobs", []):
        if j.get("isListed") is False:
            continue
        loc = j.get("location", "") or ""
        if j.get("isRemote") and "remote" not in loc.lower():
            loc = (loc + " (Remote)").strip()
        for sec in j.get("secondaryLocations", []) or []:
            loc += " / " + (sec.get("location", "") if isinstance(sec, dict) else str(sec))
        pay = ""
        comp = (j.get("compensation") or {}).get("compensationTierSummary") or ""
        if comp:
            pay = comp.replace(" • ", "; ")
        out.append(dict(
            title=j.get("title", ""),
            location=loc,
            posted=parse_dt(j.get("publishedAt")),
            link=j.get("jobUrl", ""),
            job_id=str(j.get("id", "")),
            pay=pay,
            desc=(j.get("descriptionPlain") or strip_html(j.get("descriptionHtml", ""))),
        ))
    return out


def fetch_lever(slug):
    return _lever_rows(get_json(f"https://api.lever.co/v0/postings/{slug}?mode=json"))


def _lever_rows(d):
    out = []
    for j in d:
        cats = j.get("categories") or {}
        loc = cats.get("location", "") or ""
        if j.get("workplaceType") == "remote" and "remote" not in loc.lower():
            loc += " (Remote)"
        sr = j.get("salaryRange") or {}
        out.append(dict(
            title=j.get("text", ""),
            location=loc,
            posted=parse_dt(j.get("createdAt")),
            link=j.get("hostedUrl", ""),
            job_id=str(j.get("id", "")),
            pay=money(sr.get("min"), sr.get("max")),
            desc=(j.get("descriptionPlain", "") + "\n" + "\n".join(
                (l.get("text", "") + "\n" + strip_html(l.get("content", "")))
                for l in j.get("lists", []) or [])),
        ))
    return out


def fetch_lever_eu(slug):
    d = get_json(f"https://api.eu.lever.co/v0/postings/{slug}?mode=json")
    return _lever_rows(d)


def fetch_workable(slug):
    d = get_json(f"https://apply.workable.com/api/v1/widget/accounts/{slug}?details=true")
    out = []
    for j in d.get("jobs", []):
        parts = [j.get("city"), j.get("state"), j.get("country")]
        loc = ", ".join(p for p in parts if p)
        if j.get("telecommuting"):
            loc = (loc + " (Remote)").strip()
        out.append(dict(
            title=j.get("title", ""), location=loc,
            posted=parse_dt(j.get("published_on") or j.get("created_at")),
            link=j.get("url") or j.get("application_url", ""),
            job_id=str(j.get("shortcode", "")), pay="",
            desc=strip_html(j.get("description", "")),
        ))
    return out


def fetch_smartrecruiters(slug):
    out, offset = [], 0
    while offset < 500:
        d = get_json(f"https://api.smartrecruiters.com/v1/companies/{slug}/postings?limit=100&offset={offset}")
        items = d.get("content", [])
        for j in items:
            l = j.get("location") or {}
            if (l.get("country") or "us").lower() != "us":  # two-letter codes such as IN are also US states
                continue
            loc = ", ".join(p for p in [l.get("city"), l.get("region"), (l.get("country") or "").upper()] if p)
            if l.get("remote"):
                loc += " (Remote)"
            out.append(dict(
                title=j.get("name", ""), location=loc,
                posted=parse_dt(j.get("releasedDate")),
                link=f"https://jobs.smartrecruiters.com/{slug}/{j.get('id', '')}",
                job_id=str(j.get("id", "")), pay="",
            ))
        offset += 100
        if len(items) < 100:
            break
    return out


def fetch_recruitee(slug):
    d = get_json(f"https://{slug}.recruitee.com/api/offers/")
    out = []
    for j in d.get("offers", []):
        loc = j.get("location") or ", ".join(p for p in [j.get("city"), j.get("country")] if p)
        if j.get("remote"):
            loc += " (Remote)"
        out.append(dict(
            title=j.get("title", ""), location=loc,
            posted=parse_dt(j.get("published_at") or j.get("created_at")),
            link=j.get("careers_url", ""), job_id=str(j.get("id", "")), pay="",
            desc=strip_html(j.get("description", "")) + "\n" + strip_html(j.get("requirements", "")),
        ))
    return out


FETCHERS = {
    "greenhouse": fetch_greenhouse, "ashby": fetch_ashby, "lever": fetch_lever,
    "lever-eu": fetch_lever_eu, "workable": fetch_workable,
    "smartrecruiters": fetch_smartrecruiters, "recruitee": fetch_recruitee,
}


# ---- Company list ----
def read_csv(path):
    if not path.exists():
        return []
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


# Companies that sell training or placement to students. They are not the employer, so they are never listed.
NOT_EMPLOYERS = re.compile(r"ace ?it ?careers|optech ?it ?careers|opt ?nation|united ?opt|acetech", re.I)


def load_companies(extra=True):
    """Company boards from boards.csv, plus boards seen in the SimplifyJobs new-grad list."""
    comps, seen = [], set()

    def add(name, ats, slug):
        ats, slug = ats.strip().lower(), slug.strip()
        if ats not in FETCHERS or not slug or re.search(r"%|[\s]", slug if ats != "ashby" else "") or (ats, slug.lower()) in seen:
            return
        if NOT_EMPLOYERS.search(name) or NOT_EMPLOYERS.search(slug):
            return
        seen.add((ats, slug.lower()))
        comps.append((name.strip(), ats, slug))

    for r in read_csv(BOARDS):
        add(r["Company"], r["ATS"], r["Board slug"])
    if extra:
        try:
            for name, ats, slug in simplify_boards():
                add(name, ats, slug)
        except Exception as e:  # noqa: BLE001
            print(f"[warn] SimplifyJobs list failed: {e}", file=sys.stderr)
    return comps


SIMPLIFY_URL = ("https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/"
                "dev/.github/scripts/listings.json")
LINK_PATTERNS = [
    ("greenhouse", re.compile(r"(?:job-boards|boards)\.greenhouse\.io/([^/?#]+)", re.I)),
    ("ashby", re.compile(r"jobs\.ashbyhq\.com/([^/?#]+)", re.I)),
    ("lever", re.compile(r"jobs\.lever\.co/([^/?#]+)", re.I)),
    ("lever-eu", re.compile(r"jobs\.eu\.lever\.co/([^/?#]+)", re.I)),
    ("workable", re.compile(r"apply\.workable\.com/([^/?#]+)", re.I)),
    ("smartrecruiters", re.compile(r"(?:jobs|careers)\.smartrecruiters\.com/([^/?#]+)", re.I)),
    ("recruitee", re.compile(r"https?://([a-z0-9-]+)\.recruitee\.com", re.I)),
]


def simplify_boards():
    data = get_json(SIMPLIFY_URL, timeout=60)
    for j in data:
        if not j.get("active", True) or not j.get("is_visible", True):
            continue
        url = j.get("url", "")
        for ats, pat in LINK_PATTERNS:
            m = pat.search(url)
            if m:
                yield j.get("company_name", m.group(1)), ats, m.group(1)
                break


def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()
