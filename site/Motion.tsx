import { forwardRef, type ComponentType } from "react"
import { useMotionValue, useSpring } from "framer-motion"

const still = () => !window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches

// the button leans toward the pointer
export function withMagnet(Component: ComponentType<any>): ComponentType<any> {
    return forwardRef<any, any>(function Magnet(props, ref) {
        const { style, ...rest } = props
        const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 })
        const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 })
        return (
            <Component {...rest} ref={ref} style={{ ...style, x, y }}
                onPointerMove={(e: any) => {
                    props.onPointerMove?.(e)
                    if (still()) return
                    const r = e.currentTarget.getBoundingClientRect()
                    x.set((e.clientX - r.left - r.width / 2 + x.get()) * 0.28)
                    y.set((e.clientY - r.top - r.height / 2 + y.get()) * 0.28)
                }}
                onPointerLeave={(e: any) => { props.onPointerLeave?.(e); x.set(0); y.set(0) }} />
        )
    })
}

// letters flip like the departures board when you point at a menu link
export function withFlipText(Component: ComponentType<any>): ComponentType<any> {
    return forwardRef<any, any>(function FlipText(props, ref) {
        return (
            <Component {...props} ref={ref}
                onMouseEnter={(e: any) => {
                    props.onMouseEnter?.(e)
                    const box = e.currentTarget as any
                    if (still() || box.__flip) return
                    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
                    let node: Node | null = walk.nextNode()
                    while (node && !node.nodeValue?.trim()) node = walk.nextNode()
                    if (!node) return
                    const n = node, word = n.nodeValue || "", t0 = performance.now(), G = "ABCDEFGHJKLMNPRSTUVXYZ0123456789"
                    box.__flip = true
                    const step = (t: number) => {
                        const k = Math.min(1, (t - t0) / 420), done = Math.floor(k * word.length)
                        n.nodeValue = k === 1 ? word : word.slice(0, done) + word.slice(done).replace(/\S/g, () => G[(Math.random() * G.length) | 0])
                        if (k < 1) requestAnimationFrame(step); else box.__flip = false
                    }
                    requestAnimationFrame(step)
                }} />
        )
    })
}
