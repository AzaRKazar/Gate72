import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

/*
 * The job board for Gate 72.
 * Paste the address of jobs.json into "Data URL" to show the full, hourly list.
 * While that box is empty it shows the small saved sample below.
 */

const SAMPLE_DATE = "2026-12-17T07:38Z"
const SAMPLE: any[] = [] // the few saved example jobs are left out of this copy

type Job = {
    t: string; c: string; u: string; i: string; k: string; lv: string; y: number | null
    f: string; z: string; m: number | null; at: string; pay: string; read: boolean; n: number
    p: string[]; s: string[]; w: string[]; a: string[]; l: string[]; x: string[]
}

const clean = (j: any): Job => ({
    t: j.t || "", c: j.c || "", u: j.u || "", i: j.i || "", k: j.k || "", lv: j.lv || "unknown",
    n: Number(j.n) || 0, y: typeof j.y === "number" ? j.y : null, f: j.f || "", z: (j.z || "").split(" (")[0],
    m: j.m || null, at: j.at || "", pay: j.pay || "", read: !!j.read,
    p: j.p || [], s: j.s || [], w: (j.w || []).filter((x: string) => x !== "Not stated"),
    a: j.a || [], l: j.l || [], x: j.x || [],
})
const SAMPLE_JOBS = SAMPLE.map(clean)
const ACCT = ["", "Needs an account", "May need an account"]

const VISA: Record<string, string> = {
    citizen: "US citizens only",
    status: "Citizen or green card",
    clearance: "Security clearance",
    export: "Export rules",
    nosponsor: "May not sponsor",
    sponsor: "Mentions sponsorship",
    none: "No limit found",
    unread: "Not checked yet",
}
const BLOCKS = ["citizen", "status", "clearance"]
const visaKeys = (j: Job) => (j.a.length ? j.a : [j.read ? "none" : "unread"])
const tone = (k: string) =>
    BLOCKS.includes(k) ? "stop" : k === "none" || k === "sponsor" ? "go" : k === "unread" ? "quiet" : "check"

const LEVELS: [string, string][] = [
    ["", "All levels"], ["intern", "Internships"], ["early", "0 to 2 years"],
    ["mid", "3 years or more"], ["unknown", "Years not stated"],
]
const levelText = (j: Job) =>
    j.lv === "intern" ? "Internship"
        : j.y === 0 ? "None asked" : j.y ? `${j.y}+ ${j.y === 1 ? "year" : "years"}`
        : j.lv === "early" ? "New graduate" : j.lv === "mid" ? "Senior role" : "Not stated"

/* One download for the whole page. If GitHub doesn't answer, the same file comes from jsDelivr, a free copy service. */
const get = (url: string): Promise<any> => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000)
    return fetch(url, { signal: c.signal }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).finally(() => clearTimeout(t))
}
const load = (url: string): Promise<any> => {
    const w = window as any
    w.__tdjData = w.__tdjData || {}
    if (!w.__tdjData[url]) {
        const m = url.match(/^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([^/]+)\/(.+)$/)
        w.__tdjData[url] = get(url).catch((e) => { if (!m) throw e; return get(`https://cdn.jsdelivr.net/gh/${m[1]}@${m[2]}/${m[3]}`) })
        w.__tdjData[url].catch(() => { delete w.__tdjData[url] })
    }
    return w.__tdjData[url]
}

/* Some companies give only the day, which we store as midnight. Those cards count days, not hours. */
const daysOld = (at: string, now: number) => {
    if (!/T00:00Z$/.test(at || "")) return null
    const d = new Date(now)
    return Math.max(0, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.parse(at)) / 864e5))
}
const hoursLeft = (j: Job, now: number) => {
    const t = Date.parse(j.at)
    return isNaN(t) ? null : 72 - (now - t) / 36e5
}

const NOT_SORTED = "Not sorted yet"
const FILTERS: { key: string; label: string; get: (j: Job) => string[] }[] = [
    { key: "field", label: "Job type", get: (j) => [j.k] },
    { key: "lang", label: "Language", get: (j) => j.l },
    { key: "tool", label: "Technology", get: (j) => j.x },
    { key: "state", label: "State", get: (j) => j.s },
    { key: "work", label: "Work style", get: (j) => j.w },
    { key: "industry", label: "Industry", get: (j) => [j.i || NOT_SORTED] },
    { key: "size", label: "Company size", get: (j) => [j.z] },
    { key: "acct", label: "To apply", get: (j) => [ACCT[j.n] || "Not marked"] },
    { key: "via", label: "Job portal", get: (j) => [j.f] },
    { key: "visa", label: "Visa wording", get: (j) => visaKeys(j).map((k) => VISA[k] || k) },
    { key: "pay", label: "Top pay", get: (j) => [100, 125, 150, 200].filter((n) => (j.m || 0) >= n).map((n) => `$${n}K or more`) },
]

const KEY = "three-day-jobs-saved"
const readSaved = (): string[] => {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]") } catch { return [] }
}

interface Props { dataUrl?: string; pageSize?: number; blue?: string; red?: string; ink?: string; sky?: string; style?: React.CSSProperties }

/**
 * Boarding pass job board with search and filters
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function JobBoard({
    dataUrl = "", pageSize = 8, blue = "#1D3FBF", red = "#E5412D", ink = "#101B4D", sky = "#E3ECFA", style,
}: Props) {
    const [live, setLive] = React.useState<{ jobs: Job[]; updated: string } | null>(null)
    const [state, setState] = React.useState<"ok" | "loading" | "error">(dataUrl ? "loading" : "ok")
    const [now, setNow] = React.useState(Date.parse(SAMPLE_DATE))
    const [q, setQ] = React.useState("")
    const [level, setLevel] = React.useState("")
    const [pick, setPick] = React.useState<Record<string, string>>({})
    const [hide, setHide] = React.useState(true)
    const [more, setMore] = React.useState(false)
    const [shown, setShown] = React.useState(pageSize)
    const [saved, setSaved] = React.useState<string[]>([])
    const [onlySaved, setOnlySaved] = React.useState(false)
    const [onlyAcct, setOnlyAcct] = React.useState(false)
    const uid = React.useId()

    React.useEffect(() => {
        setSaved(readSaved())
        setNow(Date.now())
        const timer = setInterval(() => setNow(Date.now()), 60000)
        return () => clearInterval(timer)
    }, [])

    React.useEffect(() => {
        if (!dataUrl) { setLive(null); setState("ok"); return }
        let stop = false
        setState("loading")
        load(dataUrl)
            .then((d) => {
                if (stop) return
                setLive({ jobs: (d.jobs || []).map(clean), updated: d.updated || "" })
                setState("ok")
            })
            .catch(() => { if (!stop) setState("error") })
        return () => { stop = true }
    }, [dataUrl])

    // "See matching jobs" on the pass maker sets the filters here
    React.useEffect(() => {
        const on = (e: any) => { setQ(""); setOnlySaved(false); setOnlyAcct(false); setLevel(e.detail.level); setPick({ field: e.detail.field }); setShown(pageSize) }
        window.addEventListener("tdj-find", on)
        return () => window.removeEventListener("tdj-find", on)
    }, [pageSize])

    // stamps land when their pass scrolls into view
    const box = React.useRef<HTMLDivElement>(null)
    const eye = React.useRef<IntersectionObserver | null>(null)
    React.useEffect(() => {
        if (!box.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        if (!eye.current) eye.current = new IntersectionObserver((es) => es.forEach((e) => {
            if (!e.isIntersecting) return
            eye.current?.unobserve(e.target)
            Array.from(e.target.children).forEach((s, i) =>
                s.animate([{ opacity: 0, transform: "scale(2.4) rotate(-12deg)" }, { opacity: 1, transform: "scale(.93) rotate(-2deg)", offset: 0.7 }, { opacity: 1, transform: getComputedStyle(s).transform }], { duration: 380, delay: 120 + i * 140, easing: "cubic-bezier(.3,0,.3,1)", fill: "backwards" }))
        }), { threshold: 0.8 })
        box.current.querySelectorAll(".stamps:not([data-in])").forEach((x) => { x.setAttribute("data-in", ""); eye.current?.observe(x) })
    })
    React.useEffect(() => () => { eye.current?.disconnect(); eye.current = null }, [])

    const all = React.useMemo(() => {
        const list = dataUrl ? live?.jobs || [] : SAMPLE_JOBS
        return list
            .filter((j) => /^https?:\/\//.test(j.u))
            .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
    }, [dataUrl, live])

    const options = React.useMemo(() =>
        Object.fromEntries(FILTERS.map((f) => {
            const n: Record<string, number> = {}
            all.forEach((j) => f.get(j).forEach((v) => { if (v) n[v] = (n[v] || 0) + 1 }))
            return [f.key, Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))]
        })), [all])

    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const fits = (j: Job, skip = "") => {
        if (live && (hoursLeft(j, now) ?? 1) <= 0) return false
        if (onlySaved && !saved.includes(j.u)) return false
        if (onlyAcct && !j.n) return false
        if (level && j.lv !== level) return false
        for (const f of FILTERS) if (f.key !== skip && pick[f.key] && !f.get(j).includes(pick[f.key])) return false
        const text = [j.t, j.c, j.k, j.i, ...j.p, ...j.s, ...j.l, ...j.x].join(" ").toLowerCase()
        return words.every((w) => text.includes(w))
    }
    const matched = all.filter((j) => fits(j))
    const accounts = all.filter((j) => j.n && !(live && (hoursLeft(j, now) ?? 1) <= 0) && !(hide && j.a.some((k) => BLOCKS.includes(k)))).length
    const visaPicked = !!pick.visa
    const blocked = matched.filter((j) => j.a.some((k) => BLOCKS.includes(k)))
    const list = hide && !visaPicked && !onlySaved ? matched.filter((j) => !blocked.includes(j)) : matched
    const active = Object.entries(pick).filter(([k, v]) => v && k !== "industry").length
    const any = !!(q || level || active || pick.industry || onlySaved || onlyAcct)
    const perIndustry: Record<string, number> = {}
    all.forEach((j) => {
        if (!fits(j, "industry") || (hide && !visaPicked && !onlySaved && j.a.some((k) => BLOCKS.includes(k)))) return
        perIndustry[j.i || NOT_SORTED] = (perIndustry[j.i || NOT_SORTED] || 0) + 1
    })
    const industries = options.industry.map(([v]) => v).sort((a, b) => Number(a === NOT_SORTED) - Number(b === NOT_SORTED) || a.localeCompare(b))

    const reset = () => { setQ(""); setLevel(""); setPick({}); setOnlySaved(false); setOnlyAcct(false); setShown(pageSize) }
    const toggleSave = (u: string) => {
        const next = saved.includes(u) ? saved.filter((x) => x !== u) : [...saved, u]
        setSaved(next)
        try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {}
    }
    const updated = dataUrl ? live?.updated : SAMPLE_DATE
    const when = updated && !isNaN(Date.parse(updated))
        ? new Date(updated).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : ""

    return (
        <div className="tdj" style={{ ...style, width: "100%", ["--blue" as any]: blue, ["--red" as any]: red, ["--ink" as any]: ink, ["--sky" as any]: sky }}>
            <style>{CSS}</style>
            <div className="desk">
                <div className="row1">
                    <label className="search">
                        <span>Search jobs</span>
                        <input type="search" value={q} placeholder="Role, company, skill or city"
                            onChange={(e) => { setQ(e.target.value); setShown(pageSize) }} />
                    </label>
                    <button type="button" className="all" aria-expanded={more} aria-controls={uid + "f"} onClick={() => setMore(!more)}>
                        {more ? "Close filters" : "All filters"}{active ? ` (${active})` : ""}
                    </button>
                </div>
                <div className="chips" role="group" aria-label="Experience">
                    {LEVELS.map(([v, label]) => (
                        <button type="button" key={v} aria-pressed={level === v} onClick={() => { setLevel(v); setShown(pageSize) }}>{label}</button>
                    ))}
                    {!!accounts && <button type="button" aria-pressed={onlyAcct} title="Jobs on a large company’s own career site" onClick={() => { setOnlyAcct(!onlyAcct); setShown(pageSize) }}>Account sites ({accounts})</button>}
                    <button type="button" className="star" aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>Saved ({saved.length})</button>
                </div>
                {!!industries.length && (
                    <div className="inds" role="group" aria-label="Industry">
                        <p>Industry of the company <small>Our best guess</small></p>
                        <div>
                            <button type="button" aria-pressed={!pick.industry} onClick={() => { setPick({ ...pick, industry: "" }); setShown(pageSize) }}>All industries</button>
                            {industries.map((v) => (
                                <button type="button" key={v} aria-pressed={pick.industry === v} className={perIndustry[v] ? "" : "none"}
                                    onClick={() => { setPick({ ...pick, industry: pick.industry === v ? "" : v }); setShown(pageSize) }}>{v} <small>{perIndustry[v] || 0}</small></button>
                            ))}
                        </div>
                    </div>
                )}
                {more && (
                    <div className="grid" id={uid + "f"}>
                        {FILTERS.filter((f) => f.key !== "industry" && (f.key !== "acct" || options.acct.length > 1)).map((f) => (
                            <label key={f.key}>
                                <span>{f.label}</span>
                                <select value={pick[f.key] || ""} onChange={(e) => { setPick({ ...pick, [f.key]: e.target.value }); setShown(pageSize) }}>
                                    <option value="">Any</option>
                                    {options[f.key].map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}
                                </select>
                            </label>
                        ))}
                    </div>
                )}
                <label className="hide">
                    <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
                    <span>Hide jobs that ask for citizenship, a green card or a security clearance</span>
                </label>
            </div>

            <div className="status" aria-live="polite">
                <p>
                    <b>{state === "loading" ? "Loading jobs" : state === "error" ? "" : `${list.length} ${list.length === 1 ? "job" : "jobs"}`}</b>
                    {state === "ok" && hide && !visaPicked && !onlySaved && blocked.length ? `, ${blocked.length} hidden` : ""}
                    {any && <button type="button" onClick={reset}>Clear search</button>}
                </p>
                <p>{dataUrl ? (when ? `Last checked ${when}` : "") : `Preview: real postings saved ${when}. Some may have closed.`}</p>
            </div>

            {onlyAcct && <p className="acct">These open on the company’s own career site, which may ask you to make an account before you apply.</p>}
            {state === "error" && <p className="empty">The job list didn’t load. Refresh the page to try again.</p>}
            {state === "ok" && !list.length && (
                <p className="empty">{onlySaved && !saved.length ? "No saved jobs yet. Press Save on any pass to keep it here." : "No jobs match this search. Remove a filter or try a broader word."}</p>
            )}

            <div className="passes" ref={box}>
                {list.slice(0, shown).map((j) => {
                    const h = hoursLeft(j, now), days = daysOld(j.at, now)
                    const on = saved.includes(j.u)
                    const v = visaKeys(j)
                    const place = j.p.length ? j.p[0] + (j.p.length > 1 ? ` and ${j.p.length - 1} more` : "") : "See posting"
                    const skills = [...j.l, ...j.x].slice(0, 6)
                    return (
                        <article className="pass" key={j.u}>
                            <div className="main">
                                <div className="top"><h3>{j.c}</h3><span>{j.k}</span></div>
                                <p className="title">{j.t}</p>
                                <dl>
                                    <div className="wide"><dt>Location</dt><dd>{place}</dd></div>
                                    <div><dt>Experience</dt><dd>{levelText(j)}</dd></div>
                                    <div><dt>{j.m ? "Pay up to" : "Work style"}</dt><dd>{j.m ? `$${j.m}K` : j.w.join(", ") || "Not stated"}</dd></div>
                                </dl>
                                {!!skills.length && <p className="skills">{skills.join(", ")}</p>}
                                <div className="stamps">{v.map((k) => <span key={k} className={"stamp " + tone(k)}>{VISA[k] || k}</span>)}</div>
                            </div>
                            <div className="stub">
                                <div className="left">
                                    {h === null ? <><b className="small">No date</b><span>on the posting</span></>
                                        : h > 0 ? days !== null ? <><b>{days ? `${days}d` : "New"}</b><span>{days ? "since it was posted" : "posted today"}</span></> : <><b>{Math.max(1, Math.floor(72 - h))}h</b><span>since it was posted</span></>
                                        : <><b className="small">Over</b><span>3 days old</span></>}
                                    <i aria-hidden="true"><em style={{ width: `${h === null ? 0 : Math.min(100, Math.max(0, (h / 72) * 100))}%` }} /></i>
                                    {h !== null && h > 0 && <span className="go">Leaves in {Math.max(1, Math.ceil(h))}h</span>}
                                </div>
                                <div className="acts">
                                    <a href={j.u} target="_blank" rel="noopener noreferrer" aria-label={`View posting: ${j.t} at ${j.c}`}>View job</a>
                                    <button type="button" aria-pressed={on} aria-label={`${on ? "Remove from saved" : "Save"}: ${j.t} at ${j.c}`} onClick={() => toggleSave(j.u)}>{on ? "Saved" : "Save"}</button>
                                    <small>{ACCT[j.n] || `via ${j.f || "company site"}`}</small>
                                </div>
                            </div>
                        </article>
                    )
                })}
            </div>
            {list.length > shown && <button type="button" className="next" onClick={() => setShown(shown + pageSize * 2)}>Show {Math.min(pageSize * 2, list.length - shown)} more</button>}
        </div>
    )
}

const CSS = `
.tdj{container-type:inline-size;font-family:"Familjen Grotesk",sans-serif;color:var(--ink);font-size:16px;line-height:1.35;box-sizing:border-box}
.tdj *{box-sizing:border-box;margin:0}
.tdj button,.tdj input,.tdj select{font:inherit;color:inherit}
.tdj button,.tdj select,.tdj a,.tdj .hide{cursor:pointer}
.tdj :focus-visible{outline:3px solid var(--red);outline-offset:2px}
.tdj .desk{background:#fff;border-radius:6px;padding:24px;display:grid;gap:18px}
.tdj .row1{display:flex;gap:12px;align-items:flex-end}
.tdj .search{flex:1;min-width:0}
.tdj .search span,.tdj .grid span{display:block;font-size:14px;font-weight:600;margin-bottom:6px}
.tdj .search input{width:100%;height:56px;border:2px solid var(--ink);border-radius:4px;padding:0 16px;font-size:19px;background:#fff}
.tdj .search input::placeholder{color:#5A648C;opacity:1}
.tdj .all{height:56px;padding:0 22px;border:2px solid var(--ink);border-radius:4px;background:var(--ink);color:#fff;font-weight:600;white-space:nowrap}
.tdj .all:hover{background:var(--blue);border-color:var(--blue)}
.tdj .chips{display:flex;flex-wrap:wrap;gap:8px}
.tdj .chips button{min-height:42px;padding:0 16px;border:1.5px solid #B9C5E2;border-radius:4px;background:#fff;font-weight:600}
.tdj .chips button:hover{border-color:var(--ink)}
.tdj .chips button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}
.tdj .chips .star{margin-left:auto}
.tdj .acct{margin:0 0 16px;font-size:15px;line-height:1.5}
.tdj .inds p{font-size:14px;font-weight:600;margin:0 0 8px}
.tdj .inds p small{font-size:14px;font-weight:400;margin-left:8px}
.tdj .inds>div{display:flex;flex-wrap:wrap;gap:6px}
.tdj .inds button{min-height:38px;padding:0 12px;border:1.5px solid #B9C5E2;border-radius:4px;background:#fff;font-size:15px;white-space:nowrap}
.tdj .inds button small{font-size:13px;font-weight:600;margin-left:4px}
.tdj .inds button:hover{border-color:var(--ink)}
.tdj .inds button.none:not([aria-pressed=true]){color:#5A678F;border-style:dashed}
.tdj .inds button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}
.tdj .grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;padding-top:18px;border-top:2px dashed #B9C5E2}
.tdj .grid select{width:100%;height:46px;border:1.5px solid #B9C5E2;border-radius:4px;background:#fff;padding:0 8px}
.tdj .hide{display:flex;gap:10px;align-items:flex-start}
.tdj .hide input{width:20px;height:20px;flex:none;accent-color:var(--blue)}
.tdj .status{display:flex;justify-content:space-between;gap:6px 24px;flex-wrap:wrap;padding:22px 0 14px}
.tdj .status b{font-weight:600;font-size:19px}
.tdj .status button{border:0;background:none;text-decoration:underline;text-underline-offset:3px;font-weight:600;margin-left:10px;padding:4px}
.tdj .empty{background:#fff;border-radius:6px;padding:40px 24px;font-size:19px}
.tdj .passes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.tdj .pass{display:flex;background:#fff;border-radius:8px;min-width:0}
.tdj .main{flex:1;min-width:0;padding:0 20px 20px;display:flex;flex-direction:column;gap:14px}
.tdj .top{margin:0 -20px;padding:12px 20px;background:var(--blue);color:#fff;border-radius:8px 0 0 0;display:flex;justify-content:space-between;align-items:center;gap:12px}
.tdj h3{font-family:"Big Shoulders",sans-serif;font-weight:800;font-size:28px;line-height:1;letter-spacing:.005em;overflow-wrap:anywhere}
.tdj .top span{font-size:14px;text-align:right}
.tdj .title{font-size:19px;font-weight:600;line-height:1.25;text-wrap:pretty;min-height:2.5em}
.tdj dl{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}
.tdj dl .wide{grid-column:1/-1}
.tdj dt{font-size:13px;color:#4E598A}
.tdj dd{font-weight:600}
.tdj .skills{font-size:14px;color:#3B4677}
.tdj .stamps{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:2px}
.tdj .stamp{font-family:"Big Shoulders",sans-serif;font-weight:800;font-size:18px;line-height:1;padding:6px 10px 5px;border:2.5px solid;border-radius:4px;transform:rotate(-2deg)}
.tdj .stamp:nth-child(even){transform:rotate(1.5deg)}
.tdj .go{color:#0B6B4F}.tdj .stop{color:#BF2B1A}.tdj .check{color:#8A3B00}.tdj .quiet{color:#5A648C;border-style:dashed}
.tdj .stub{position:relative;width:132px;flex:none;border-left:3px dotted #AAB8DC;padding:16px 14px;display:flex;flex-direction:column;justify-content:space-between;gap:18px}
.tdj .stub:before,.tdj .stub:after{content:"";position:absolute;left:-13px;width:22px;height:22px;border-radius:50%;background:var(--sky)}
.tdj .stub:before{top:-11px}.tdj .stub:after{bottom:-11px}
.tdj .left b{display:block;font-family:"Big Shoulders",sans-serif;font-weight:800;font-size:48px;line-height:.9;font-variant-numeric:tabular-nums}
.tdj .left b.small{font-size:28px;line-height:1}
.tdj .left span{font-size:14px;line-height:1.25;display:block}.tdj .left .go{margin-top:7px;font-weight:600}
.tdj .left i{display:block;height:6px;background:var(--sky);margin-top:10px;border-radius:3px;overflow:hidden}
.tdj .left em{display:block;height:100%;background:var(--red)}
.tdj .acts{display:grid;gap:8px}
.tdj .acts a,.tdj .acts button{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:4px;font-weight:600;text-decoration:none}
.tdj .acts a{background:var(--ink);color:#fff}
.tdj .acts a:hover{background:var(--blue)}
.tdj .acts button{background:none;border:1.5px solid #B9C5E2}
.tdj .acts button[aria-pressed=true]{background:#FFD9D3;border-color:#FFD9D3}
.tdj .acts small{font-size:13px;color:#4E598A;text-align:center;overflow-wrap:anywhere}
.tdj .next{display:block;margin:28px auto 0;min-height:52px;padding:0 28px;border:2px solid var(--ink);border-radius:4px;background:none;font-weight:600;font-size:17px}
.tdj .next:hover{background:var(--ink);color:#fff}
@container (max-width:900px){.tdj .passes{grid-template-columns:minmax(0,1fr)}.tdj .grid{grid-template-columns:repeat(3,minmax(0,1fr))}.tdj .title{min-height:0}}
@container (max-width:560px){
.tdj .desk{padding:18px 16px}.tdj .inds{min-width:0}.tdj .inds>div{flex-wrap:nowrap;overflow-x:auto;margin:0 -16px;padding:3px 16px 8px}.tdj .inds button{flex:none;min-height:42px}.tdj .grid{grid-template-columns:repeat(2,minmax(0,1fr))}.tdj .chips .star{margin-left:0}
.tdj .row1{flex-direction:column;align-items:stretch}.tdj .search input{font-size:17px}
.tdj .pass{flex-direction:column}.tdj .top{border-radius:8px 8px 0 0}
.tdj .stub{width:auto;border-left:0;border-top:3px dotted #AAB8DC;flex-direction:row;align-items:center;padding:16px 20px}
.tdj .stub:before{top:-13px;left:-11px}.tdj .stub:after{bottom:auto;top:-13px;left:auto;right:-11px}
.tdj .acts{grid-template-columns:auto auto}.tdj .acts a,.tdj .acts button{padding:0 14px}.tdj .acts small{display:none}}
`

addPropertyControls(JobBoard, {
    dataUrl: { type: ControlType.String, title: "Data URL", defaultValue: "", placeholder: "https://…/jobs.json" },
    pageSize: { type: ControlType.Number, title: "Jobs shown", defaultValue: 8, min: 2, max: 50, step: 2, displayStepper: true },
    blue: { type: ControlType.Color, title: "Blue", defaultValue: "#1D3FBF" },
    red: { type: ControlType.Color, title: "Red", defaultValue: "#E5412D" },
    ink: { type: ControlType.Color, title: "Ink", defaultValue: "#101B4D" },
    sky: { type: ControlType.Color, title: "Page color", defaultValue: "#E3ECFA" },
})
