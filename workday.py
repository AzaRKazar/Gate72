"""Reads public Workday career sites, the same list their own search page shows.

A site is named "tenant|server|site", for example "nvidia|wd5|NVIDIAExternalCareerSite".
Sites whose robots.txt asks crawlers to stay out are skipped.
"""
import html
import json
import re
import threading
import time
import urllib.request
import urllib.robotparser
from datetime import datetime, timedelta, timezone

UA = "Mozilla/5.0 (Three Day Jobs; free student job list; github.com/AzaRKazar/three-day-jobs)"
PAGE, MAX_PAGES, MAX_DETAILS = 20, 5, 25
TAGS = re.compile(r"<[^>]+>")


class Busy(Exception):
    """Workday asked us to slow down too many times, so this run stops."""


class Pace:
    """One shared speed limit. When Workday says "too many requests", everyone waits and the speed is halved."""

    def __init__(self, per_second=1.5, stop_after=6):
        self.gap, self.next, self.lock = 1 / per_second, 0.0, threading.Lock()
        self.sent, self.warnings, self.stop_after, self.log = 0, 0, stop_after, []
        self.start = time.time()

    def wait(self):
        with self.lock:
            if self.warnings >= self.stop_after:
                raise Busy("stopped: Workday asked us to slow down")
            at = max(time.time(), self.next)
            self.next, self.sent = at + self.gap, self.sent + 1
        time.sleep(max(0, at - time.time()))

    def slow_down(self, seconds):
        with self.lock:
            if time.time() + 5 < self.next - self.gap:  # already waiting because of an earlier warning
                return
            self.warnings += 1
            self.gap = min(self.gap * 2, 8)
            self.next = time.time() + seconds
            self.log.append((round(time.time() - self.start), self.sent, seconds, round(self.gap, 2)))


PACE = Pace()


def call(url, body=None, timeout=20, accept="application/json"):
    kind = {"Content-Type": "application/json"} if body is not None else {}
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept, **kind},
                                 data=json.dumps(body).encode() if body is not None else None)
    for attempt in range(4):
        PACE.wait()
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:  # noqa: BLE001
            code = getattr(e, "code", 0)
            if attempt == 3 or code in (400, 401, 403, 404, 410, 422):
                raise
            if code == 429:
                said = (e.headers.get("Retry-After") or "") if e.headers else ""
                PACE.slow_down(min(int(said), 300) if said.isdigit() else 60)


def check_rules(host, site):
    """Raises PermissionError when the site asks crawlers to stay out, or when its rules can't be read."""
    rp = urllib.robotparser.RobotFileParser()
    try:
        text = call(host + "/robots.txt", accept="text/plain, */*")
    except Busy:
        raise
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
        except Busy:
            raise
        except Exception:  # noqa: BLE001  one closed job must not stop the rest
            continue
        noon = (now - timedelta(days=days_ago(r.get("postedOn")))).replace(hour=12, minute=0, second=0, microsecond=0)
        locs = [x for x in [info.get("location")] + (info.get("additionalLocations") or []) if x]
        out.append(dict(title=r["title"], places=locs or [r.get("locationsText") or ""], country=((info.get("country") or {}).get("descriptor") or ""),
                        remote=info.get("remoteType") or "", posted=min(noon, now), link=info.get("externalUrl") or f"{host}/{site}{r['externalPath']}",
                        desc=plain(info.get("jobDescription"))))
    return out
