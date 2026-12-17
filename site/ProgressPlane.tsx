import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

/**
 * A plane that flies across the top as you read down the page
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 */
export default function ProgressPlane({ line = "#D23420", plane = "#FFFFFF", edge = "#101B4D", style }: { line?: string; plane?: string; edge?: string; style?: React.CSSProperties }) {
    const bar = React.useRef<HTMLDivElement>(null)
    const fly = React.useRef<HTMLDivElement>(null)
    React.useEffect(() => {
        let id = 0, now = 0
        const step = () => {
            id = 0
            const max = document.documentElement.scrollHeight - window.innerHeight
            const to = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
            const d = to - now
            now = Math.abs(d) < 0.0004 ? to : now + d * 0.18
            if (bar.current) bar.current.style.transform = `scaleX(${now})`
            if (fly.current) {
                fly.current.style.left = `calc(${now * 100}% - ${now * 30}px)`
                fly.current.style.opacity = now > 0.004 ? "1" : "0"
                fly.current.style.transform = `rotate(${Math.max(-16, Math.min(16, d * 700))}deg)${d < -0.0004 ? " scaleX(-1)" : ""}`
            }
            if (now !== to) id = requestAnimationFrame(step)
        }
        const go = () => { if (!id) id = requestAnimationFrame(step) }
        go()
        window.addEventListener("scroll", go, { passive: true })
        window.addEventListener("resize", go)
        return () => { cancelAnimationFrame(id); window.removeEventListener("scroll", go); window.removeEventListener("resize", go) }
    }, [])
    return (
        <div aria-hidden="true" style={{ ...style, position: "relative", width: "100%", height: "100%", pointerEvents: "none" }}>
            <div ref={bar} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 4, background: line, transform: "scaleX(0)", transformOrigin: "0 0" }} />
            <div ref={fly} style={{ position: "absolute", top: -1, left: 0, width: 30, height: 30, opacity: 0, transition: "opacity .3s" }}>
                <svg viewBox="-1 -1 26 26" width="30" height="30" style={{ marginTop: -11 + 4 }}><path d="M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2-7h-4l-2 2h-3l2-4-2-4h3l2 2h4l-2-7h3z" fill={plane} stroke={edge} strokeWidth="1.6" strokeLinejoin="round" /></svg>
            </div>
        </div>
    )
}

addPropertyControls(ProgressPlane, {
    line: { type: ControlType.Color, title: "Line", defaultValue: "#D23420" },
    plane: { type: ControlType.Color, title: "Plane", defaultValue: "#FFFFFF" },
    edge: { type: ControlType.Color, title: "Edge", defaultValue: "#101B4D" },
})
