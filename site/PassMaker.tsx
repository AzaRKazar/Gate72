import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

/* Lets a visitor make a job search boarding pass and save it as a picture. Nothing typed here is sent anywhere. */

const FIELDS = ["Software engineering", "AI and machine learning", "Data engineering", "Data science and analytics", "Cloud, DevOps and SRE", "Security", "Backend", "Frontend", "Full stack", "Mobile", "Hardware and embedded", "QA and testing", "IT and support", "Customer and solutions engineering"]
const LEVELS: [string, string, string][] = [["intern", "Internship", "an internship"], ["early", "0 to 2 years", "an early career job"], ["mid", "3 years or more", "a job"]]
const SKILLS = ["Python", "Java", "JavaScript", "TypeScript", "C++", "SQL", "Go", "React", "AWS", "Docker", "Kubernetes", "PyTorch", "LLMs", "Spark", "Tableau"]
const SHORT: Record<string, string> = { "Customer and solutions engineering": "Solutions engineering", "Data science and analytics": "Data science", "Cloud, DevOps and SRE": "Cloud and DevOps", "AI and machine learning": "AI and ML", "Hardware and embedded": "Hardware" }
const SAY: Record<string, string> = { "AI and machine learning": "AI and machine learning", "IT and support": "IT and support", "QA and testing": "QA and testing", Backend: "backend engineering", Frontend: "frontend engineering", "Full stack": "full stack engineering", Mobile: "mobile engineering", "Hardware and embedded": "hardware and embedded systems" }
const NW = 1200, NH = 627
const PLANE = "M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2-7h-4l-2 2h-3l2-4-2-4h3l2 2h4l-2-7h3z"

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

interface Props { dataUrl?: string; siteUrl?: string; blue?: string; red?: string; ink?: string; style?: React.CSSProperties }

/**
 * Make your own boarding pass
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function PassMaker({ dataUrl = "", siteUrl = "", blue = "#1D3FBF", red = "#D23420", ink = "#101B4D", style }: Props) {
    const [name, setName] = React.useState("")
    const [from, setFrom] = React.useState("")
    const [field, setField] = React.useState(FIELDS[0])
    const [level, setLevel] = React.useState("early")
    const [skills, setSkills] = React.useState<string[]>(["Python", "SQL"])
    const [jobs, setJobs] = React.useState<any[] | null>(null)
    const [note, setNote] = React.useState("")
    const [canShare, setCanShare] = React.useState(false)
    const cv = React.useRef<HTMLCanvasElement>(null)

    const lv = LEVELS.find((l) => l[0] === level)!
    const site = siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")
    const post = `I’m looking for ${lv[2]} in ${SAY[field] || field[0].toLowerCase() + field.slice(1)}.${skills.length ? ` I work with ${skills.length > 1 ? skills.slice(0, -1).join(", ") + " and " + skills[skills.length - 1] : skills[0]}.` : ""}\n\nI made this pass on Gate 72, a free list of US tech jobs for international students. Every job on it was posted in the last 72 hours.${siteUrl ? "\n" + siteUrl : ""}`

    const count = React.useMemo(() => jobs && jobs.filter((j) => j.k === field && j.lv === level && !(j.a || []).some((x: string) => ["citizen", "status", "clearance"].includes(x)) && Date.now() - Date.parse(j.at) < 72 * 36e5).length, [jobs, field, level])

    const draw = React.useCallback(() => {
        const c = cv.current, g = c?.getContext("2d")
        if (!c || !g) return
        const D = (s: number) => `800 ${s}px "Big Shoulders", "Arial Narrow", sans-serif`
        const B = (s: number, w = 600) => `${w} ${s}px "Familjen Grotesk", Arial, sans-serif`
        const fit = (t: string, max: number, size: number, f = D, min = 24) => { let s = size; g.font = f(s); while (g.measureText(t).width > max && s > min) { s -= 2; g.font = f(s) } let x = t; while (g.measureText(x).width > max && x.length > 3) x = x.slice(0, -2).trimEnd() + "…"; return x }
        g.setTransform(1, 0, 0, 1, 0, 0)
        g.fillStyle = blue; g.fillRect(0, 0, NW, NH)
        for (let x = -30, i = 0; x < NW; x += 52, i++) { g.fillStyle = i % 2 ? "#fff" : red; g.beginPath(); g.moveTo(x + 10, 0); g.lineTo(x + 42, 0); g.lineTo(x + 32, 18); g.lineTo(x, 18); g.fill() }
        g.textBaseline = "alphabetic"
        g.fillStyle = "#fff"; g.font = D(38); g.fillText("Gate 72", 60, 590)
        if (site) { g.font = B(25, 400); g.textAlign = "right"; g.fillText(site, NW - 60, 588); g.textAlign = "left" }
        g.save()
        g.translate(NW / 2, 290); g.rotate(-0.026); g.translate(-NW / 2, -290)
        const X = 60, Y = 70, WW = 1080, H = 440, SX = 850
        g.shadowColor = "rgba(8,14,50,.45)"; g.shadowBlur = 40; g.shadowOffsetY = 18
        g.fillStyle = "#fff"; g.beginPath(); (g as any).roundRect(X, Y, WW, H, 16); g.fill()
        g.shadowColor = "transparent"
        g.save(); g.beginPath(); (g as any).roundRect(X, Y, WW, H, 16); g.clip()
        g.fillStyle = red; g.fillRect(X, Y, SX - X, 78); g.restore()
        g.fillStyle = "#fff"; g.font = D(44); g.fillText("Boarding pass", X + 34, Y + 54)
        g.textAlign = "right"; const who = fit(name.trim() || "International student", 400, 29, B, 18); g.fillText(who, SX - 30, Y + 50); g.textAlign = "left"
        const label = (t: string, x: number, y: number) => { g.fillStyle = "#4E598A"; g.font = B(23, 400); g.fillText(t, x, y) }
        label("From", X + 34, Y + 124)
        g.fillStyle = ink; const a = fit(from.trim() || "Campus", 250, 62); g.fillText(a, X + 34, Y + 182)
        g.save(); g.translate(X + 318, Y + 138); g.scale(2, 2); g.fillStyle = blue; g.fill(new Path2D(PLANE)); g.restore()
        label("To", X + 400, Y + 124)
        g.fillStyle = ink; const b = fit(SHORT[field] || field, 360, 62, D, 34); g.fillText(b, X + 400, Y + 182)
        label("Class", X + 34, Y + 250); g.fillStyle = ink; g.font = D(46); g.fillText(lv[1], X + 34, Y + 298)
        label("Carrying", X + 400, Y + 250); g.fillStyle = ink; const k = fit(skills.join(", ") || "Curiosity", 360, 46, D, 26); g.fillText(k, X + 400, Y + 298)
        g.save(); g.translate(X + 36, Y + 338); g.rotate(-0.03); g.strokeStyle = "#0B6B4F"; g.lineWidth = 5; g.font = D(38); const sw = g.measureText("Ready to board").width + 36; g.strokeRect(0, 0, sw, 58); g.fillStyle = "#0B6B4F"; g.fillText("Ready to board", 18, 43); g.restore()
        g.strokeStyle = "#AAB8DC"; g.lineWidth = 5; g.setLineDash([2, 12]); g.lineCap = "round"; g.beginPath(); g.moveTo(SX, Y + 18); g.lineTo(SX, Y + H - 12); g.stroke(); g.setLineDash([])
        g.fillStyle = blue; for (const y of [Y, Y + H]) { g.beginPath(); g.arc(SX, y, 18, 0, 7); g.fill() }
        const now = new Date()
        label("Boarding", SX + 34, Y + 124); g.fillStyle = ink; g.font = D(58); g.fillText(now.toLocaleDateString("en-US", { month: "short" }) + " " + now.getDate(), SX + 34, Y + 182)
        label("Gate closes", SX + 34, Y + 250); g.fillStyle = ink; g.font = D(46); g.fillText("When hired", SX + 34, Y + 298)
        g.restore()
    }, [name, from, field, lv, skills, blue, red, ink, site])

    React.useEffect(() => { draw() }, [draw])
    React.useEffect(() => {
        let stop = false
        const f = (document as any).fonts
        if (f) Promise.all([f.load('800 40px "Big Shoulders"'), f.load('600 20px "Familjen Grotesk"'), f.load('400 20px "Familjen Grotesk"')]).then(() => { if (!stop) draw() }).catch(() => {})
        return () => { stop = true }
    }, [draw])
    React.useEffect(() => {
        try { setCanShare(/Android|iPhone|iPad/i.test(navigator.userAgent) && !!navigator.canShare && navigator.canShare({ files: [new File([""], "a.png", { type: "image/png" })] })) } catch {}
        if (!dataUrl) return
        let stop = false
        load(dataUrl).then((d) => { if (!stop) setJobs(d.jobs || []) }).catch(() => {})
        return () => { stop = true }
    }, [dataUrl])

    const blob = () => new Promise<Blob>((ok, no) => cv.current ? cv.current.toBlob((b) => (b ? ok(b) : no(new Error("empty"))), "image/png") : no(new Error("none")))
    const save = async () => {
        try {
            const url = URL.createObjectURL(await blob())
            const a = document.createElement("a"); a.href = url; a.download = "my-job-boarding-pass.png"; a.click()
            setTimeout(() => URL.revokeObjectURL(url), 5000)
            setNote("Saved. Attach the picture to your post.")
        } catch { setNote("The picture didn’t save. Try again in another browser.") }
    }
    const share = async () => {
        try { await navigator.share({ files: [new File([await blob()], "my-job-boarding-pass.png", { type: "image/png" })], text: post }) }
        catch (e: any) { if (e?.name !== "AbortError") setNote("Sharing didn’t open. Save the picture instead.") }
    }
    const copy = async () => {
        try { await navigator.clipboard.writeText(post); setNote("Post text copied.") } catch { setNote("Copying didn’t work in this browser.") }
    }
    const toJobs = () => {
        window.dispatchEvent(new CustomEvent("tdj-find", { detail: { field, level } }))
        document.getElementById("jobs")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
    }
    const flip = (s: string) => setSkills(skills.includes(s) ? skills.filter((x) => x !== s) : skills.length < 4 ? [...skills, s] : skills)

    return (
        <div className="pm" style={{ ...style, width: "100%", ["--blue" as any]: blue, ["--red" as any]: red, ["--ink" as any]: ink }}>
            <style>{CSS}</style>
            <div className="form">
                <div className="two">
                    <label><span>Your name</span><input value={name} maxLength={40} placeholder="Optional" autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
                    <label><span>School or city</span><input value={from} maxLength={30} placeholder="Optional" autoComplete="off" onChange={(e) => setFrom(e.target.value)} /></label>
                </div>
                <label><span>The job you want</span><select value={field} onChange={(e) => setField(e.target.value)}>{FIELDS.map((f) => <option key={f}>{f}</option>)}</select></label>
                <fieldset><legend>Your experience</legend><div className="chips">{LEVELS.map(([v, t]) => <button type="button" key={v} aria-pressed={level === v} onClick={() => setLevel(v)}>{t}</button>)}</div></fieldset>
                <fieldset><legend>Your top skills (up to 4)</legend><div className="chips">{SKILLS.map((s) => <button type="button" key={s} aria-pressed={skills.includes(s)} disabled={!skills.includes(s) && skills.length >= 4} onClick={() => flip(s)}>{s}</button>)}</div></fieldset>
                <p className="small">What you type stays in your browser.</p>
            </div>
            <div className="out">
                <canvas ref={cv} width={NW} height={NH} role="img" aria-label={`Boarding pass for ${name || "an international student"}, to ${field}, ${lv[1]}, skills ${skills.join(", ") || "none chosen"}`} />
                <div className="acts">
                    {canShare ? <button type="button" className="main" onClick={share}>Share my pass</button> : <button type="button" className="main" onClick={save}>Save as a picture</button>}
                    <button type="button" onClick={copy}>Copy post text</button>
                    {!!count && <button type="button" onClick={toJobs}>See {count} matching {count === 1 ? "job" : "jobs"}</button>}
                </div>
                <p className="small" role="status">{note || (jobs && !count ? "No matching jobs right now. The list changes every hour." : "\u00a0")}</p>
            </div>
        </div>
    )
}

const CSS = `
.pm{container-type:inline-size;box-sizing:border-box;font-family:"Familjen Grotesk",sans-serif;color:var(--ink);font-size:16px;line-height:1.35;display:block}
.pm *{box-sizing:border-box;margin:0}
.pm button,.pm input,.pm select{font:inherit;color:inherit}
.pm .form{background:#fff;border-radius:8px;padding:26px;display:grid;gap:20px;margin-bottom:28px}
.pm .two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.pm label span,.pm legend{display:block;font-weight:600;font-size:15px;margin-bottom:7px;padding:0}
.pm fieldset{border:0;padding:0;min-width:0}
.pm input,.pm select{width:100%;height:50px;border:2px solid var(--ink);border-radius:4px;background:#fff;padding:0 12px}
.pm input::placeholder{color:#5A648C;opacity:1}
.pm .chips{display:flex;flex-wrap:wrap;gap:8px}
.pm .chips button{min-height:42px;padding:0 14px;border:1.5px solid #B9C5E2;border-radius:4px;background:#fff;font-weight:600;cursor:pointer}
.pm .chips button:hover{border-color:var(--ink)}
.pm .chips button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}
.pm .chips button:disabled{color:#6A749B;background:#F1F4FB;cursor:not-allowed;border-color:#DCE3F2}
.pm :focus-visible{outline:3px solid #FF7A66;outline-offset:2px}
.pm .small{font-size:15px}
.pm .out{color:#fff}
.pm canvas{display:block;width:100%;height:auto;aspect-ratio:1200/627}
.pm .acts{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 12px}
.pm .acts button{min-height:52px;padding:0 20px;border:2px solid #fff;border-radius:4px;background:none;color:#fff;font-weight:600;cursor:pointer}
.pm .acts button:hover{background:rgba(255,255,255,.16)}
.pm .acts .main{background:var(--red);border-color:var(--red)}
.pm .acts .main:hover{background:var(--ink);border-color:var(--ink)}
@container (min-width:880px){.pm .form{float:left;width:40%;margin:0}.pm .out{margin-left:calc(40% + 40px)}}
.pm:after{content:"";display:block;clear:both}
@container (max-width:480px){.pm .form{padding:20px 16px}.pm .acts button{flex:1 1 100%}}
`

addPropertyControls(PassMaker, {
    dataUrl: { type: ControlType.String, title: "Data URL", defaultValue: "" },
    siteUrl: { type: ControlType.String, title: "Site address", defaultValue: "", placeholder: "https://…" },
    blue: { type: ControlType.Color, title: "Blue", defaultValue: "#1D3FBF" },
    red: { type: ControlType.Color, title: "Red", defaultValue: "#D23420" },
    ink: { type: ControlType.Color, title: "Ink", defaultValue: "#101B4D" },
})
