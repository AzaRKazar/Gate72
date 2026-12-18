import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

/* Explains the airport idea. "guide" is the short key above the jobs, "story" is the full section. */

const RED = "#D6361F", INK = "#0F1B4D"
interface Pair { trouble: string; help: string; link?: string; linkText?: string }
interface Props { view?: "guide" | "story"; title?: string; story?: string; pairs?: Pair[]; style?: React.CSSProperties }

const GUIDE = [
    { k: "pass", t: "Each card is one job", d: "We call it a boarding pass. View job opens the company’s own page." },
    { k: "clock", t: "The big number is its age", d: "5h means it went up 5 hours ago. After 72 hours, the job leaves this site." },
    { k: "stamp", t: "The stamp is the visa rule", d: "We look for visa wording in the posting and put it on the front." },
]
const STORY = "Every international student’s life here starts with a flight. Mine was from Chennai to New York, to study at Stony Brook.\n\nLooking for a job later felt a lot like that airport. Every job closes, like a gate. Some are closed to you because of your passport. And often nobody tells you until you reach the counter.\n\nSo I built Gate 72 to work like a departures board. You see what’s open, how new it is and which visa rules it mentions, before you spend an hour applying."
const PAIRS: Pair[] = [
    { trouble: "You find a good job, but it went up weeks ago.", help: "You only see jobs from the last 72 hours. That’s the 72 in Gate 72." },
    { trouble: "The visa rule is near the end of a long posting.", help: "It’s a stamp on the front of the card." },
    { trouble: "You fill in the whole form, then read “US citizens only”.", help: "Those jobs stay hidden unless you ask to see them." },
    { trouble: "Your own clock is running. On post-completion OPT, you can be without a job for 90 days in total.", help: "Pick your level and your industry, and start with the jobs that fit you.", link: "https://studyinthestates.dhs.gov/sevis-help-hub/student-records/fm-student-employment/unemployment-counter", linkText: "Read the OPT rule" },
    { trouble: "You do all of this far from home, and it feels like you’re the only one.", help: "You aren’t. Keep scrolling for twelve stops that many of us know." },
]

const Icon = ({ k }: { k: string }) => (
    <svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true">
        {k === "pass" && <><rect x="2" y="7" width="60" height="34" rx="5" fill="#fff" stroke={INK} strokeWidth="3" /><path d="M2 12a5 5 0 0 1 5-5h35v10H2z" fill="#1D3FBF" /><path d="M44 8v32" stroke={INK} strokeWidth="3" strokeDasharray="3 4" /><path d="M10 25h24M10 32h16" stroke={INK} strokeWidth="3" /></>}
        {k === "clock" && <><circle cx="32" cy="24" r="19" fill="#fff" stroke={INK} strokeWidth="3" /><path d="M32 24V5a19 19 0 0 1 18 13z" fill={RED} /><path d="M32 12v12l8 6" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>}
        {k === "stamp" && <g transform="rotate(-6 32 24)"><rect x="4" y="11" width="56" height="26" rx="4" fill="none" stroke="#0B6B4F" strokeWidth="3.5" /><path d="M13 24h38" stroke="#0B6B4F" strokeWidth="5" strokeDasharray="10 4" /></g>}
    </svg>
)

/**
 * Why an airport
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function WhyAirport({ view = "story", title = "Why an airport?", story = STORY, pairs = PAIRS, style }: Props) {
    if (view === "guide")
        return (
            <div className="wa" style={{ ...style, width: "100%" }}>
                <style>{CSS}</style>
                <ul className="guide" aria-label="How to read the cards">
                    {GUIDE.map((x) => <li key={x.k}><Icon k={x.k} /><div><b>{x.t}</b><p>{x.d}</p></div></li>)}
                </ul>
            </div>
        )
    return (
        <div className="wa story" style={{ ...style, width: "100%" }}>
            <style>{CSS}</style>
            <div className="tell">
                <h2>{title}</h2>
                <div>{story.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
            </div>
            <h3>What we run into, and what Gate 72 does about it</h3>
            <ul className="pairs">
                {pairs.map((x, i) => (
                    <li key={i}>
                        <p className="bad">{x.trouble}</p>
                        <p className="good">{x.help}{x.link && <a href={x.link} target="_blank" rel="noopener noreferrer">{x.linkText || "Read more"}</a>}</p>
                    </li>
                ))}
            </ul>
        </div>
    )
}

const CSS = `
.wa{container-type:inline-size;box-sizing:border-box;font-family:"Familjen Grotesk",sans-serif;color:${INK};font-size:18px;line-height:1.45}
.wa *{box-sizing:border-box;margin:0}
.wa ul{list-style:none;padding:0}
.wa .guide{display:grid;grid-template-columns:repeat(3,1fr);gap:20px 32px}
.wa .guide li{display:flex;gap:14px;align-items:flex-start}
.wa .guide svg{flex:none;margin-top:2px}
.wa .guide b{font-size:18px;line-height:1.3;display:block}
.wa .guide p{font-size:16px;line-height:1.4;margin-top:3px}
.wa.story{color:#fff}
.wa .tell{display:grid;grid-template-columns:5fr 7fr;gap:56px;align-items:start}
.wa h2{font-family:"Big Shoulders",sans-serif;font-weight:800;font-size:72px;line-height:.95}
.wa .tell p{font-size:21px;line-height:1.5;text-wrap:pretty}.wa .tell p+p{margin-top:18px}
.wa h3{font-size:22px;line-height:1.3;font-weight:600;margin:64px 0 20px}
.wa .pairs{display:grid;gap:14px}
.wa .pairs li{display:grid;grid-template-columns:1fr 1fr;background:#fff;color:${INK};border-radius:8px;position:relative;overflow:hidden}
.wa .pairs p{padding:22px 30px;font-size:18px;line-height:1.4;text-wrap:pretty}
.wa .bad{background:#FFD9D1}
.wa .good{font-weight:600;border-left:3px dotted #AAB8DC}
.wa .pairs li:before,.wa .pairs li:after{content:"";position:absolute;left:calc(50% - 9px);width:22px;height:22px;border-radius:50%;background:#1D3FBF}
.wa .pairs li:before{top:-11px}.wa .pairs li:after{bottom:-11px}
.wa .good a{display:block;width:fit-content;margin-top:6px;font-weight:400;font-size:16px;color:inherit;text-underline-offset:3px}
.wa a:focus-visible{outline:3px solid ${RED};outline-offset:2px}
@container (max-width:820px){.wa .guide{grid-template-columns:1fr;gap:16px}.wa .tell{grid-template-columns:1fr;gap:20px}.wa h2{font-size:52px}.wa .tell p{font-size:19px}.wa h3{margin:44px 0 16px}}
@container (max-width:560px){
.wa .pairs li{grid-template-columns:1fr}.wa .pairs p{padding:18px 20px}
.wa .good{border-left:0;border-top:3px dotted #AAB8DC}
.wa .pairs li:before,.wa .pairs li:after{display:none}}
`

addPropertyControls(WhyAirport, {
    view: { type: ControlType.Enum, title: "View", options: ["guide", "story"], optionTitles: ["Short guide", "Full story"], defaultValue: "story" },
    title: { type: ControlType.String, title: "Title", defaultValue: "Why an airport?", hidden: (p: any) => p.view === "guide" },
    story: { type: ControlType.String, title: "Story", displayTextArea: true, defaultValue: STORY, hidden: (p: any) => p.view === "guide" },
    pairs: { type: ControlType.Array, title: "Struggles", hidden: (p: any) => p.view === "guide", defaultValue: PAIRS, control: { type: ControlType.Object, controls: { trouble: { type: ControlType.String, title: "Struggle", displayTextArea: true }, help: { type: ControlType.String, title: "What we do", displayTextArea: true }, link: { type: ControlType.String, title: "Link" }, linkText: { type: ControlType.String, title: "Link text" } } } },
})
