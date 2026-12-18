import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

/* The airport departures board at the top of Gate 72. Shows live jobs from jobs.json. */

const W = { c: 14, t: 24, p: 13, h: 4 }
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
type Row = { c: string; t: string; p: string; h: string; u: string; label: string }
const EMPTY: Row = { c: "", t: "", p: "", h: "", u: "", label: "" }

const tidy = (s: string) => s.toUpperCase().replace(/[–—]/g, "-").replace(/[^A-Z0-9 +#&./-]/g, " ").replace(/\s+/g, " ").trim()
const cut = (s: string, n: number) => {
    if (s.length <= n) return s
    const x = s.slice(0, n + 1)
    return x.slice(0, Math.max(x.lastIndexOf(" "), 0) || n).replace(/[ ,&/-]+$/, "")
}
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

function choose(jobs: any[], now: number): Row[] {
    const used = new Set<string>()
    const fit: Row[] = [], rest: Row[] = []
    for (const j of jobs) {
        const left = 72 - (now - Date.parse(j.at)) / 36e5
        if (!(left > 0) || !/^https?:\/\//.test(j.u || "") || used.has(j.c)) continue
        if ((j.a || []).some((x: string) => ["citizen", "status", "clearance", "nosponsor"].includes(x))) continue
        const parts = j.t.split(/,| - | – | \(|\)|\[|\]|:/).map((x: string) => x.trim()).filter(Boolean)
        const vague = (x: string) => /^((20\d\d|summer|fall|spring|winter|intern(ship)?s?|co-?op|new grad|program)\s*)+$/i.test(x)
        const real = parts.find((x: string) => !vague(x)) || parts[0] || ""
        const title = tidy(j.lv === "intern" && !/intern|co-?op/i.test(real) ? real + " Intern" : real)
        const p0 = (j.p || [])[0] || ""
        const place = /^remote/i.test(p0) || /united states/i.test(p0) ? "REMOTE" : tidy(p0.replace(/^hybrid\s*-?\s*/i, "").split(",")[0].replace(/\(.*/, ""))
        const c = tidy(j.c)
        if (c.length > W.c || !title || !place) continue
        used.add(j.c)
        const d = new Date(now), hrs = Math.max(1, Math.floor(72 - left))
        const days = /T00:00Z$/.test(j.at) ? Math.max(0, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.parse(j.at)) / 864e5)) : null
        const row = { c, t: cut(title, W.t), p: cut(place, W.p), h: days === null ? hrs + "H" : days ? days + "D" : "NEW", u: j.u, label: `${j.t} at ${j.c}, posted ${days === null ? hrs + " hours ago" : days ? days + (days > 1 ? " days ago" : " day ago") : "today"}` }
        const early = j.lv === "early" || j.lv === "intern"
        ;(early && title.length <= W.t && place.length <= W.p ? fit : rest).push(row)
    }
    return [...fit, ...rest].slice(0, 30)
}

interface Props { dataUrl?: string; rows?: number; seconds?: number; board?: string; tile?: string; red?: string; style?: React.CSSProperties }

/**
 * Split flap departures board
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function FlipBoard({ dataUrl = "", rows = 5, seconds = 8, board = "#0B1338", tile = "#1A2557", red = "#FF7A66", style }: Props) {
    const [all, setAll] = React.useState<Row[]>([])
    const [page, setPage] = React.useState(0)
    const [tick, setTick] = React.useState(99)
    const [paused, setPaused] = React.useState(false)
    const [calm, setCalm] = React.useState(false)
    const [failed, setFailed] = React.useState(false)
    const root = React.useRef<HTMLDivElement>(null)
    const seen = React.useRef(true)

    React.useEffect(() => {
        const m = window.matchMedia("(prefers-reduced-motion: reduce)")
        const on = () => { setCalm(m.matches); if (m.matches) setPaused(true) }
        on()
        m.addEventListener("change", on)
        const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting })
        if (root.current) io.observe(root.current)
        return () => { m.removeEventListener("change", on); io.disconnect() }
    }, [])

    React.useEffect(() => {
        if (!dataUrl) return
        let stop = false
        load(dataUrl).then((d) => { if (!stop) { setAll(choose(d.jobs || [], Date.now())); setTick(0) } }).catch(() => { if (!stop) setFailed(true) })
        return () => { stop = true }
    }, [dataUrl])

    // letters settle from left to right
    React.useEffect(() => {
        if (tick >= 34) return
        if (calm) { setTick(99); return }
        const t = setTimeout(() => setTick((n) => n + 1), 45)
        return () => clearTimeout(t)
    }, [tick, calm])

    const pages = Math.max(1, Math.floor(all.length / rows))
    const next = React.useCallback(() => { setPage((p) => (p + 1) % pages); setTick(0) }, [pages])
    React.useEffect(() => {
        if (paused || pages < 2) return
        const t = setInterval(() => { if (seen.current && !document.hidden) next() }, seconds * 1000)
        return () => clearInterval(t)
    }, [paused, pages, seconds, next])

    const shown = Array.from({ length: rows }, (_, i) => all[page * rows + i] || EMPTY)
    if (!all.length) shown[0] = { ...EMPTY, c: failed ? "BOARD OFF" : "LOADING", t: failed ? "SEE THE JOBS BELOW" : "" }

    const cells = (s: string, n: number, r: number, from: number, cls: string) => (
        <span className={"w " + cls} aria-hidden="true">
            {Array.from({ length: n }, (_, i) => {
                const end = cls === "h" ? s.padStart(n)[i] : s[i] || " "
                const settle = 3 + r * 2 + Math.floor((from + i) * 0.42)
                const moving = tick < settle && tick < 34
                const ch = moving ? (end === " " && (i + tick) % 3 ? " " : GLYPHS[(i * 7 + r * 11 + tick * 5) % GLYPHS.length]) : end
                return <i key={i} className={moving ? "m" : ""}>{ch}</i>
            })}
        </span>
    )

    return (
        <div ref={root} className="fb" style={{ ...style, width: "100%", ["--board" as any]: board, ["--tile" as any]: tile, ["--hot" as any]: red }}>
            <style>{CSS}</style>
            <div className="top"><b>Departures</b>
                <span>
                    {pages > 1 && <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Start the board" : "Pause the board"}>{paused ? "Start" : "Pause"}</button>}
                    {pages > 1 && <button type="button" onClick={next}>Next jobs</button>}
                </span>
            </div>
            <div className="heads" aria-hidden="true"><span className="c">Company</span><span className="t">Role</span><span className="p">To</span><span className="h">Age</span></div>
            {shown.map((x, r) => {
                const inner = <>{cells(x.c, W.c, r, 0, "c")}{cells(x.t, W.t, r, 14, "t")}{cells(x.p, W.p, r, 38, "p")}{cells(x.h, W.h, r, 51, "h")}</>
                return x.u ? <a className="r" key={r} href={x.u} target="_blank" rel="noopener noreferrer" aria-label={x.label}>{inner}</a> : <div className="r" key={r}>{inner}</div>
            })}
        </div>
    )
}

const CSS = `
.fb{container-type:inline-size;box-sizing:border-box;font-family:"Familjen Grotesk",sans-serif;color:#fff}
.fb *{box-sizing:border-box}
.fb{background:var(--board);border-radius:10px;padding:18px 20px 22px;box-shadow:0 24px 48px -12px rgba(16,27,77,.5)}
.fb .top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}
.fb .top b{font-family:"Big Shoulders",sans-serif;font-weight:800;font-size:28px;line-height:1}
.fb .top span{display:flex;gap:8px}
.fb button{font:600 15px/1 "Familjen Grotesk",sans-serif;color:#fff;background:none;border:1.5px solid #6C7BB5;border-radius:4px;min-height:40px;padding:0 14px;cursor:pointer}
.fb button:hover{background:var(--tile)}
.fb :focus-visible{outline:3px solid var(--hot);outline-offset:2px}
.fb .heads,.fb .r{display:grid;grid-template-columns:14fr 24fr 13fr 4fr;column-gap:14px}
.fb .heads{font-size:14px;color:#C3CDF2;padding-bottom:6px}
.fb .r{padding:4px 0;color:#fff;text-decoration:none;border-radius:4px}
.fb .w{display:flex;gap:2px;min-width:0}
.fb i{flex:1 1 0;min-width:0;height:38px;display:flex;align-items:center;justify-content:center;font:800 23px/1 "Big Shoulders",sans-serif;font-style:normal;background:linear-gradient(var(--tile) 49%,var(--board) 49%,var(--board) 52%,var(--tile) 52%);border-radius:3px;white-space:pre}
.fb a.r:hover i{background:linear-gradient(#2F45A8 49%,var(--board) 49%,var(--board) 52%,#2F45A8 52%)}
.fb .w.h i{color:var(--hot)}
.fb i.m{animation:fbf 90ms linear infinite}
@keyframes fbf{0%{transform:scaleY(1)}50%{transform:scaleY(.55)}100%{transform:scaleY(1)}}
@container (max-width:860px){.fb .heads,.fb .r{column-gap:8px}.fb i{font-size:17px;height:32px}.fb .w{gap:1px}}
@container (max-width:620px){
.fb .heads{display:none}
.fb .r{grid-template-columns:14fr 4fr;row-gap:3px;padding:7px 0}
.fb .w.p{display:none}.fb .w.t{grid-column:1/-1;grid-row:2}
.fb .w.h{grid-row:1;grid-column:2}
.fb i{height:28px;font-size:18px}.fb .w.t i{height:23px;font-size:14px}}
@media (prefers-reduced-motion:reduce){.fb i.m{animation:none}}
`

addPropertyControls(FlipBoard, {
    dataUrl: { type: ControlType.String, title: "Data URL", defaultValue: "" },
    rows: { type: ControlType.Number, title: "Rows", defaultValue: 5, min: 2, max: 8, step: 1, displayStepper: true },
    seconds: { type: ControlType.Number, title: "Seconds", defaultValue: 8, min: 4, max: 30, step: 1 },
    board: { type: ControlType.Color, title: "Board", defaultValue: "#0B1338" },
    tile: { type: ControlType.Color, title: "Tiles", defaultValue: "#1A2557" },
    red: { type: ControlType.Color, title: "Clock", defaultValue: "#FF7A66" },
})
