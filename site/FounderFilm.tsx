import * as React from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

/* A film that plays as you scroll, like the one on Azarudeen's portfolio. The video loads from his own site. */

interface Props { video?: string; lines?: string[]; screens?: number; style?: React.CSSProperties }

/**
 * Scroll film
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function FounderFilm({ video = "https://azarkazar.github.io/mohamed-azar-portfolio/assets/video/hero.mp4", lines = ["Hi, I’m Azarudeen.", "I flew from Chennai to New York to study.", "Then came the job search.", "So I built the job board I was looking for."], screens = 2.4, style }: Props) {
    const still = RenderTarget.current() === RenderTarget.canvas
    const root = React.useRef<HTMLDivElement>(null)
    const vid = React.useRef<HTMLVideoElement>(null)
    const [on, setOn] = React.useState(0)
    const [src, setSrc] = React.useState(still ? video : "")

    React.useEffect(() => {
        const el = root.current, v = vid.current
        if (!el || !v || still) return
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        let id = 0, near = false, head = 0, busy = false, since = 0, primed = false
        // iPhones only draw a paused video after it has played once
        const prime = () => {
            if (primed) return
            primed = true
            v.play().then(() => v.pause()).catch(() => { primed = false })
        }
        const free = () => { busy = false }
        const frame = (t: number) => {
            id = 0
            if (!near) return
            const r = el.getBoundingClientRect(), h = window.innerHeight
            const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - h)))
            setOn(calm ? lines.length : Math.min(lines.length - 1, Math.floor(p * lines.length * 0.999)))
            if (v.duration && !calm) {
                const to = p * Math.max(v.duration - 0.05, 0)
                head += (to - head) * 0.14
                if (Math.abs(to - head) < 0.002) head = to
                if (busy && t - since > 600) busy = false
                if (!busy && Math.abs(v.currentTime - head) > 0.01) { busy = true; since = t; v.currentTime = head }
            }
            id = requestAnimationFrame(frame)
        }
        const far = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSrc(video); far.disconnect() } }, { rootMargin: "120% 0px" })
        const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !id) id = requestAnimationFrame(frame) })
        far.observe(el); io.observe(el)
        v.addEventListener("seeked", free)
        v.addEventListener("loadedmetadata", prime)
        window.addEventListener("touchstart", prime, { passive: true, once: true })
        return () => { near = false; cancelAnimationFrame(id); far.disconnect(); io.disconnect(); v.removeEventListener("seeked", free); v.removeEventListener("loadedmetadata", prime); window.removeEventListener("touchstart", prime) }
    }, [video, lines.length, still])

    return (
        <div ref={root} className="ff" style={{ ...style, width: "100%", ["--n" as any]: still ? 0 : screens }}>
            <style>{CSS}</style>
            <div className="stage" style={still ? { height: 760, position: "relative" } : undefined}>
                <video ref={vid} src={src || undefined} muted playsInline preload="auto" tabIndex={-1} aria-hidden="true" />
                <div className="words">
                    {lines.map((l, i) => <p key={i} className={on === i || on === lines.length ? "on" : on > i ? "gone" : ""}>{l.split(" ").map((x, k) => <span key={k} style={{ transitionDelay: k * 45 + "ms" }}>{x}&nbsp;</span>)}</p>)}
                </div>
            </div>
        </div>
    )
}

const CSS = `
.ff{height:calc(100vh + var(--n) * 100vh);background:#000;color:#fff;position:relative}
.ff .stage{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden}
.ff video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}
.ff .stage:after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(0,0,0,.82))}
.ff .words{position:absolute;z-index:1;left:0;right:0;bottom:min(9vh,90px);max-width:1160px;margin:0 auto;padding:0 40px;display:grid;align-items:end}
.ff p{grid-area:1/1;margin:0;font-family:"Big Shoulders",sans-serif;font-weight:800;font-size:clamp(52px,9vw,124px);line-height:.92;text-wrap:balance;max-width:11em}
.ff p span{display:inline-block;opacity:0;transform:translateY(.5em) rotate(4deg);transition:opacity .45s,transform .6s cubic-bezier(.2,.9,.3,1)}
.ff p.on span{opacity:1;transform:none}
.ff p.gone span{transform:translateY(-.4em)}
@media (max-width:640px){.ff .words{padding:0 20px;bottom:11svh}.ff video{height:64svh}.ff .stage:after{inset:40svh 0 0;background:linear-gradient(transparent,#000 24svh)}}
@media (prefers-reduced-motion:reduce){.ff{height:auto}.ff .stage{position:relative;height:90vh}.ff .words{gap:12px}.ff p{grid-area:auto;font-size:clamp(34px,5vw,64px)}.ff p span{transition:none}}
`

addPropertyControls(FounderFilm, {
    video: { type: ControlType.String, title: "Video", defaultValue: "https://azarkazar.github.io/mohamed-azar-portfolio/assets/video/hero.mp4" },
    lines: { type: ControlType.Array, title: "Lines", control: { type: ControlType.String }, defaultValue: ["Hi, I’m Azarudeen.", "I flew from Chennai to New York to study.", "Then came the job search.", "So I built the job board I was looking for."], maxCount: 5 },
    screens: { type: ControlType.Number, title: "Length", defaultValue: 2.4, min: 1, max: 5, step: 0.2 },
})
