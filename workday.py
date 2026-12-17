"""Reads public Workday career sites, the same list their own search page shows.

A site is named "tenant|server|site", for example "nvidia|wd5|NVIDIAExternalCareerSite".
Sites whose robots.txt asks crawlers to stay out are skipped.
"""
import html
import json
import re
import time
import urllib.request
import urllib.robotparser
from datetime import datetime, timedelta, timezone

UA = "Mozilla/5.0 (Three Day Jobs; free student job list; github.com/AzaRKazar/three-day-jobs)"
PAGE, MAX_PAGES, MAX_DETAILS = 20, 8, 40
TAGS = re.compile(r"<[^>]+>")


def call(url, body=None, timeout=20, accept="application/json"):
    kind = {"Content-Type": "application/json"} if body is not None else {}
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept, **kind},
                                 data=json.dumps(body).encode() if body is not None else None)
    for attempt in (0, 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:  # noqa: BLE001
            if attempt or getattr(e, "code", 0) in (400, 401, 403, 404, 410, 422):
                raise
            time.sleep(2)


def check_rules(host, site):
    """Raises PermissionError when the site asks crawlers to stay out, or when its rules can't be read."""
    rp = urllib.robotparser.RobotFileParser()
    try:
        text = call(host + "/robots.txt", accept="text/plain, */*")
    except Exception as e:  # noqa: BLE001
        if getattr(e, "code", 0) == 404:  # no rules at all
            return
        raise PermissionError(f"rules not readable: {type(e).__name__} {getattr(e, 'code', '')}") from e
    rp.parse(text.lower().splitlines())  # site names are matched without regard to capitals
    if not rp.can_fetch("*", f"{host}/{site}/".lower()):
        raise PermissionError("asks crawlers to stay out")


def days_ago(said):
    """Workday says "Posted Today", "Posted Yesterday", "Posted 3 Days Ago" or "Posted 30+ Days Ago"."""
    s = (said or "").lower()
    if "today" in s:
        return 0
    if "yesterday" in s:
        return 1
    m = re.search(r"(\d+)\+?\s*day", s)
    return int(m.group(1)) if m else 99


def plain(text):
    return re.sub(r"[ \t]+", " ", html.unescape(TAGS.sub(" ", re.sub(r"<(br|/p|/li|/div|/h\d)[^>]*>", "\n", text or ""))))


def fetch(slug, want, days=3):
    """Jobs posted in the last few days whose title passes `want`."""
    tenant, server, site = slug.split("|")
    host = f"https://{tenant}.{server}.myworkdayjobs.com"
    check_rules(host, site)
    api, now = f"{host}/wday/cxs/{tenant}/{site}", datetime.now(timezone.utc)
    picked, seen = [], set()
    for page in range(MAX_PAGES):
        rows = json.loads(call(api + "/jobs", {"appliedFacets": {}, "limit": PAGE, "offset": page * PAGE, "searchText": ""})).get("jobPostings") or []
        fresh = [r for r in rows if days_ago(r.get("postedOn")) <= days]
        for r in fresh:
            path = r.get("externalPath")
            if path and path not in seen and want(r.get("title") or ""):
                seen.add(path)
                picked.append(r)
        if len(rows) < PAGE or not fresh:
            break
    out = []
    for r in picked[:MAX_DETAILS]:
        try:
            info = json.loads(call(api + r["externalPath"])).get("jobPostingInfo") or {}
        except Exception:  # noqa: BLE001  one closed job must not stop the rest
            continue
        noon = (now - timedelta(days=days_ago(r.get("postedOn")))).replace(hour=12, minute=0, second=0, microsecond=0)
        locs = [x for x in [info.get("location")] + (info.get("additionalLocations") or []) if x]
        out.append(dict(title=r["title"], places=locs or [r.get("locationsText") or ""], country=((info.get("country") or {}).get("descriptor") or ""),
                        remote=info.get("remoteType") or "", posted=min(noon, now), link=info.get("externalUrl") or f"{host}/{site}{r['externalPath']}",
                        desc=plain(info.get("jobDescription"))))
    return out
