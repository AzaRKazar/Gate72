import * as React from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

/* The ups and downs between the flight and the job, as a ride. All drawings are original. */

const INK = "#101B4D", RED = "#D23420", BLUE = "#1D3FBF", PINK = "#FFD9D3", SKY = "#E3ECFA", W = "#FFFFFF", SUN = "#FFC27A", SKIN = ["#8D5A3B", "#C58C64", "#5E3A26", "#E0AC82", "#A56B45"]
const PLANE = "M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2-7h-4l-2 2h-3l2-4-2-4h3l2 2h4l-2-7h3z"

type Stop = { name: string; title: string; text: string; up: number; bg: string; fg: string; help?: boolean; last?: boolean }
const STOPS: Stop[] = [
    { name: "Airport", title: "The long hug", text: "Two suitcases and a hug that goes on too long. You walk through security and don’t look back, because you know what would happen if you did.", up: 74, bg: "#FFC9B8", fg: INK },
    { name: "Apartment", title: "The empty apartment", text: "A mattress on the floor. One bowl, one spoon. It’s so quiet that you can hear the fridge.", up: 26, bg: "#C7D3E8", fg: INK },
    { name: "Study", title: "The library at midnight", text: "Lecture, assignment, repeat. You read every slide twice and hope nobody can tell.", up: 50, bg: "#17375A", fg: W },
    { name: "Part time", title: "The closing shift", text: "You wipe the last table at eleven and walk home in the cold. The first paycheck is small. It’s also yours.", up: 32, bg: "#0B5B49", fg: W },
    { name: "Party games", title: "Cards at 2 a.m.", text: "Six people, one sofa and somebody’s terrible shuffling. Noodles for everyone. This is starting to feel like a life.", up: 88, bg: "#C22F1D", fg: W },
    { name: "Road trip", title: "Windows down", text: "A rented car, a shared playlist and no real plan. For one weekend, nobody talks about visas.", up: 100, bg: "#8FD0F5", fg: INK },
    { name: "Parents", title: "“Did you eat?”", text: "You turn the camera so they can’t see the dishes. You say everything is fine. They know.", up: 54, bg: PINK, fg: INK },
    { name: "Interviews", title: "Six rounds, one shirt", text: "You smile at a webcam for weeks. Then the email comes, and you know it from the first word: “Unfortunately.”", up: 76, bg: SKY, fg: INK },
    { name: "Alone again", title: "The dark weeks", text: "Some weeks, getting out of bed is the whole day. Depression can tell you that you’re the only one. You aren’t.", up: 4, bg: "#090D22", fg: "#D5DCF7", help: true },
    { name: "Songs", title: "A song from home", text: "It comes on by accident, the one from the kitchen radio. You play it again, and this time you sing along.", up: 32, bg: "#1A2557", fg: W },
    { name: "A friend", title: "A knock on the door", text: "They brought food and they don’t ask questions. You talk until it’s light outside.", up: 60, bg: "#FFC7A1", fg: INK },
    { name: "Next flight", title: "One more try", text: "You open the list again. There are new jobs today. You only need one yes.", up: 90, bg: BLUE, fg: W, last: true },
]
const N = STOPS.length

const Case = ({ x, y, s = 1, n = 0, o = 1, rim }: any) => {
    const st = [["#FFC27A", 14, 20], ["#8FD0F5", 66, 18], [W, 40, 46], ["#FFD9D3", 12, 48], ["#7FD1B5", 70, 46], [BLUE, 40, 20]]
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
            {rim && <path d="M9-5h14v-5a15 15 0 0 1 15-15h24a15 15 0 0 1 15 15v5h14a14 14 0 0 1 14 14v52a14 14 0 0 1-14 14H9a14 14 0 0 1-14-14V9A14 14 0 0 1 9-5z" fill={W} />}
            <path d="M32 2v-12a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v12" fill="none" stroke="#9E2314" strokeWidth="6" />
            <rect width="100" height="70" rx="9" fill={RED} /><path d="M26 0v70M74 0v70" stroke="#9E2314" strokeWidth="5" />
            {st.slice(0, Math.ceil(n / 2)).map(([c, a, b]: any, i) => i % 2 ? <rect key={i} x={a - 8} y={b - 7} width="17" height="13" rx="2" fill={c} transform={`rotate(${i * 9 - 12} ${a} ${b})`} /> : <circle key={i} cx={a} cy={b} r="8" fill={c} />)}
            <circle cx="16" cy="74" r="6" fill={INK} /><circle cx="84" cy="74" r="6" fill={INK} />
        </g>
    )
}
const Guy = ({ x, y, s = 1, c = BLUE, k = 0, hair = "#1B1420", wave }: any) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
        {wave && <path className="jr-wave" d="M30 62 L54 18" stroke={c} strokeWidth="15" strokeLinecap="round" style={{ transformOrigin: "30px 62px" }} />}
        <path d="M-36 130V76a36 36 0 0 1 72 0v54z" fill={c} /><rect x="-9" y="22" width="18" height="24" rx="8" fill={SKIN[k]} />
        <circle r="26" fill={SKIN[k]} /><path d="M-27 2a27 27 0 0 1 54 0c-9-13-18-15-27-15s-18 2-27 15z" fill={hair} />
    </g>
)
const Steam = ({ x, y, c = W }: any) => <g className="jr-steam" stroke={c} strokeWidth="5" strokeLinecap="round" fill="none" opacity=".75"><path d={`M${x} ${y}q-9-13 0-26t0-26`} /><path d={`M${x + 20} ${y}q-9-13 0-26t0-26`} /></g>

// every scene is seen through a plane window, 480 wide and 600 tall
const SCENES: React.ReactNode[] = [
    <>
        <rect width="480" height="600" fill="#FF9C86" /><rect width="480" height="260" fill="#FFB9A0" /><circle cx="330" cy="300" r="92" fill="#FFE3B0" />
        <g className="jr-plane"><g transform="translate(90 70) rotate(-18) scale(7.5)"><path d={PLANE} fill={W} /></g></g>
        <path d="M0 340h480v70H0z" fill="#E2705C" /><path d="M0 366h480" stroke="#FFD9D3" strokeWidth="4" strokeDasharray="28 20" />
        <path d="M0 410h480v190H0z" fill="#23315F" /><path d="M120 0v410M360 0v410M0 18h480" stroke={INK} strokeWidth="12" />
        <Guy x={118} y={392} s={1.15} c="#7FD1B5" k={1} hair="#8B8B93" wave /><Guy x={208} y={404} s={1.05} c="#F3A73B" k={0} />
        <Case x={300} y={476} s={1.25} />
    </>,
    <>
        <rect width="480" height="600" fill="#DDE4F1" /><rect y="430" width="480" height="170" fill="#A9B5CF" />
        <path d="M250 0v92" stroke={INK} strokeWidth="5" /><path d="M234 92h32l6 18h-44z" fill={INK} /><circle cx="250" cy="122" r="17" fill="#FFE9A8" />
        <rect x="60" y="120" width="130" height="170" fill="#24346B" stroke={W} strokeWidth="11" /><path d="M125 120v170M60 205h130" stroke={W} strokeWidth="7" /><circle cx="158" cy="160" r="13" fill="#FFF3C9" />
        <path d="M30 452h254v62a12 12 0 0 1-12 12H42a12 12 0 0 1-12-12z" fill={W} /><path d="M120 440h170a10 10 0 0 1 10 10v48H120z" fill="#6E86BD" /><rect x="38" y="428" width="82" height="34" rx="15" fill="#F2F5FB" />
        <Case x={316} y={454} s={1.1} n={1} /><path d="M346 438h46a23 23 0 0 1-46 0z" fill={BLUE} /><path d="M390 440l24-32" stroke="#59648F" strokeWidth="5" strokeLinecap="round" />
        <path d="M400 60h80v330h-80z" fill="#C3CDE2" /><path d="M400 180h80" stroke="#A9B5CF" strokeWidth="6" /><path d="M414 110v40M414 210v60" stroke="#8592B5" strokeWidth="7" strokeLinecap="round" />
    </>,
    <>
        <rect width="480" height="600" fill="#1F4A78" /><rect x="270" y="50" width="160" height="200" fill="#0D2340" stroke="#3D6C9E" strokeWidth="10" /><circle cx="366" cy="116" r="27" fill="#FFF3C9" /><circle cx="354" cy="108" r="25" fill="#0D2340" />
        <path d="M0 70h220M0 180h220" stroke="#102B4A" strokeWidth="12" />
        {[["#D23420", 14, 56], ["#FFC27A", 44, 48], ["#8FD0F5", 70, 62], ["#7FD1B5", 106, 52], [PINK, 134, 60], [W, 168, 44]].map(([c, x, h]: any, i) => <g key={i}><rect x={x} y={64 - h} width="23" height={h} fill={c} /><rect x={(x * 1.07 + 6) % 190} y={174 - ((h * 1.3) % 66)} width="21" height={(h * 1.3) % 66} fill={c} opacity=".75" /></g>)}
        <path d="M128 296L20 470h330L210 296z" fill="#FFE9A8" opacity=".32" /><path d="M120 300l92-6-12-40h-60z" fill={RED} /><path d="M196 262l66 66-28 140" fill="none" stroke={INK} strokeWidth="9" strokeLinejoin="round" />
        <path d="M0 468h480v30H0z" fill="#C27B4D" /><path d="M0 498h480v102H0z" fill="#12304F" />
        <path d="M266 468l14-96h140l14 96z" fill="#2B3A75" /><path d="M290 382h120l9 70H281z" fill="#BFE0FF" /><path d="M300 400h70M298 416h92M296 432h54" stroke="#1F4A78" strokeWidth="6" />
        <path d="M54 468v-18h120v18M66 450v-18h104v18M58 432v-18h96v18" fill={W} stroke={INK} strokeWidth="4" /><path d="M196 468v-44h42v44z" fill={W} /><path d="M238 432h12v20h-12" fill="none" stroke={W} strokeWidth="7" /><Steam x={207} y={416} />
        <Case x={110} y={512} s={0.95} n={3} />
    </>,
    <>
        <rect width="480" height="600" fill="#138068" /><rect y="440" width="480" height="160" fill="#0A4A3C" />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 60} 0h60v62a30 30 0 0 1-60 0z`} fill={i % 2 ? W : RED} />)}
        <circle cx="370" cy="196" r="56" fill={W} stroke={INK} strokeWidth="9" /><path d="M370 196l-19-34M370 196v-42" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <path d="M70 150h90" stroke={INK} strokeWidth="9" strokeLinecap="round" /><path d="M92 152l-12 60q-8 100 4 126h64q12-26 4-126l-12-60q-24 28-48 0z" fill={PINK} /><path d="M96 262h40v34H96z" fill="#E9B4AB" />
        <path d="M0 400h480v44H0z" fill="#F0C9A0" /><path d="M0 444h480v86H0z" fill="#B97746" />
        {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx="250" cy={394 - i * 11} rx="56" ry="10" fill={W} stroke="#9DB0C9" strokeWidth="3" />)}
        <path d="M380 560l10-76h62l10 76z" fill="#8FD0F5" /><path d="M424 484L340 250" stroke="#E7EEF9" strokeWidth="8" strokeLinecap="round" /><Case x={84} y={492} s={1.05} n={4} />
    </>,
    <>
        <rect width="480" height="600" fill="#7C1A2B" /><path d="M0 60q120 70 240 14t240 10" fill="none" stroke="#3E0B15" strokeWidth="5" />
        {[[40, 80], [100, 96], [165, 92], [230, 78], [300, 64], [370, 66], [440, 80]].map(([x, y], i) => <circle key={i} className="jr-blink" style={{ animationDelay: i * 0.3 + "s" }} cx={x} cy={y + 12} r="11" fill={[SUN, "#8FD0F5", W][i % 3]} />)}
        <path d="M30 250h420a30 30 0 0 1 30 30v120H0V280a30 30 0 0 1 30-30z" fill="#B23A48" />
        <Guy x={70} y={236} s={1.1} c="#F3A73B" k={0} /><Guy x={182} y={222} s={1.1} c="#7FD1B5" k={3} hair="#5B2C1B" /><Guy x={296} y={230} s={1.1} c="#8FD0F5" k={2} /><Guy x={410} y={220} s={1.1} c={W} k={4} />
        <ellipse cx="240" cy="470" rx="236" ry="96" fill="#E7A66C" /><ellipse cx="240" cy="462" rx="236" ry="96" fill="#F6C793" />
        {[-28, -10, 8, 26].map((r, i) => <g key={i} transform={`translate(230 520) rotate(${r})`}><rect x="-24" y="-96" width="48" height="70" rx="6" fill={W} stroke={INK} strokeWidth="3" /><circle cx="0" cy="-61" r="9" fill={i % 2 ? RED : INK} /></g>)}
        <path d="M60 436h84a42 34 0 0 1-84 0z" fill={BLUE} /><path d="M66 436q10-14 20 0t20 0 20 0 14 0" fill="none" stroke="#FFE9A8" strokeWidth="7" /><Steam x={92} y={420} />
        <path d="M344 440h78a39 32 0 0 1-78 0z" fill={RED} /><path d="M350 440q10-14 20 0t20 0 26 0" fill="none" stroke="#FFE9A8" strokeWidth="7" /><Case x={192} y={526} s={0.85} n={5} />
    </>,
    <>
        <rect width="480" height="600" fill="#59B7EC" /><circle cx="370" cy="110" r="54" fill="#FFE08A" /><g className="jr-cloud" fill={W}><ellipse cx="110" cy="110" rx="62" ry="21" /><ellipse cx="136" cy="92" rx="35" ry="25" /></g>
        <path d="M0 330l110-150 80 96 96-130 194 200v60H0z" fill="#3C62C9" /><path d="M110 180l34 41-30 10-30-12zM286 146l42 44-38 14-36-18z" fill={W} /><path d="M0 350q120-50 240-14t240-10v274H0z" fill="#2E9B78" />
        <path d="M222 338h36l190 262H32z" fill="#39456F" /><path d="M240 344v256" stroke={W} strokeWidth="8" strokeDasharray="26 24" className="jr-road" />
        <g><Case x={188} y={306} s={1.04} n={7} /><path d="M158 452q4-70 30-76h104q26 6 30 76z" fill="#F3A73B" /><path d="M184 446q4-46 18-50h76q14 4 18 50z" fill="#BFE6FA" /><rect x="136" y="440" width="208" height="84" rx="20" fill="#F3A73B" /><rect x="150" y="458" width="38" height="20" rx="6" fill={RED} /><rect x="292" y="458" width="38" height="20" rx="6" fill={RED} /><rect x="206" y="472" width="68" height="26" rx="4" fill={W} /><rect x="152" y="518" width="36" height="28" rx="8" fill={INK} /><rect x="292" y="518" width="36" height="28" rx="8" fill={INK} /></g>
        <circle cx="216" cy="424" r="13" fill="#1B1420" /><circle cx="264" cy="424" r="13" fill="#5B2C1B" />
    </>,
    <>
        <rect width="480" height="600" fill="#FFB9AE" /><path d="M0 120h480" stroke="#D97F72" strokeWidth="11" /><path d="M36 114V70h44v44zM102 114V54h30v60zM360 114V64h54v50z" fill={W} /><circle cx="300" cy="88" r="26" fill="#2E9B78" /><path d="M284 114h32v-14h-32z" fill={RED} />
        <path d="M0 500h480v100H0z" fill="#8E4A40" /><rect x="112" y="170" width="256" height="350" rx="30" fill={INK} /><rect x="126" y="186" width="228" height="318" rx="18" fill="#FFE9C9" />
        <path d="M126 204a18 18 0 0 1 18-18h192a18 18 0 0 1 18 18v66H126z" fill="#F6C793" /><svg x="126" y="186" width="228" height="318" viewBox="126 186 228 318"><Guy x={188} y={346} s={1.32} c="#C2416B" k={1} /><Guy x={292} y={334} s={1.36} c="#3C62C9" k={0} hair="#9A9AA3" /></svg>
        <rect x="280" y="198" width="62" height="78" rx="9" fill="#1F4A78" stroke={W} strokeWidth="4" /><circle cx="311" cy="230" r="12" fill={SKIN[4]} /><path d="M293 274v-12a18 18 0 0 1 36 0v12z" fill={RED} />
        <circle cx="240" cy="474" r="17" fill={RED} /><path d="M231 474h18" stroke={W} strokeWidth="6" strokeLinecap="round" /><Case x={318} y={488} s={0.9} n={8} /><path d="M34 500v-30h48v30zM28 470h60" fill={W} stroke={INK} strokeWidth="4" />
    </>,
    <>
        <rect width="480" height="600" fill="#C4D5F3" /><path d="M0 452h480v148H0z" fill="#8A6A58" /><path d="M0 440h480v20H0z" fill="#B58B72" />
        <path d="M92 60q0-20 18-20t18 18q0 12-18 20v14" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" /><path d="M110 92L46 128l-10 54 26 8v120h96V190l26-8-10-54z" fill={W} stroke="#9DB0C9" strokeWidth="4" /><path d="M110 92l-12 30 12 120 12-120z" fill={RED} />
        <rect x="196" y="200" width="262" height="180" rx="12" fill={INK} /><path d="M164 440l32-58h262l22 58z" fill="#2B3A75" />
        {[[208, 212, 0, "#7FD1B5"], [330, 212, 3, "#F3A73B"], [208, 294, 2, "#C2416B"], [330, 294, 1, "#3C62C9"]].map(([x, y, k, c]: any, i) => <g key={i}><rect x={x} y={y} width="116" height="76" fill="#DCE7FA" /><circle cx={x + 58} cy={y + 31} r="15" fill={SKIN[k]} /><path d={`M${x + 32} ${y + 76}v-8a26 22 0 0 1 52 0v8z`} fill={c} /></g>)}
        <g className="jr-mail"><path d="M250 90h196a10 10 0 0 1 10 10v54a10 10 0 0 1-10 10H300l-24 24v-24h-26a10 10 0 0 1-10-10v-54a10 10 0 0 1 10-10z" fill={RED} /><text x="348" y="137" textAnchor="middle" fontFamily="Big Shoulders, sans-serif" fontWeight="800" fontSize="32" fill={W}>Unfortunately,</text></g>
        <Case x={44} y={492} s={1.1} n={9} />
    </>,
    <>
        <rect width="480" height="600" fill="#111735" /><rect x="60" y="70" width="170" height="210" fill="#1B2450" stroke="#2A3566" strokeWidth="10" /><path d="M145 70v210M60 175h170" stroke="#2A3566" strokeWidth="7" />
        <g className="jr-rain" stroke="#5A6BAF" strokeWidth="4" strokeLinecap="round">{Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${76 + (i * 47) % 146} ${84 + (i * 61) % 165}l-5 20`} />)}</g>
        <rect y="470" width="480" height="130" fill="#0B1028" /><rect x="322" y="150" width="130" height="322" fill="#171E42" stroke="#232C5A" strokeWidth="8" /><circle cx="344" cy="320" r="7" fill="#3A4680" />
        <path d="M322 470h130l20 26H300z" fill="#FFC27A" className="jr-glow" /><path d="M322 464h130v8H322z" fill="#FFD9A0" /><path d="M364 462h14v10h-14zM394 462h14v10h-14z" fill="#171E42" />
        <path d="M20 500v-74a14 14 0 0 1 14-14h16v88zM20 500h280v34H20z" fill="#2A3566" /><rect x="54" y="446" width="72" height="30" rx="14" fill="#4A578F" /><path d="M96 500q4-62 62-60 34-34 78-4 50 4 56 64z" fill="#39467F" /><path d="M112 446a17 17 0 0 1 30-8z" fill="#0B0F22" />
        <rect x="238" y="544" width="40" height="22" rx="5" fill="#8FB0FF" className="jr-glow" /><Case x={92} y={538} s={0.6} n={9} o={0.45} />
    </>,
    <>
        <rect width="480" height="600" fill="#26387F" /><circle cx="350" cy="130" r="52" fill="#FFF3C9" />{[[60, 70], [140, 130], [220, 60], [440, 230], [90, 220], [270, 180]].map(([x, y], i) => <circle key={i} className="jr-blink" style={{ animationDelay: i * 0.5 + "s" }} cx={x} cy={y} r="4" fill={W} />)}
        <path d="M0 450h480v150H0z" fill="#16215A" /><path d="M0 438h480v16H0z" fill="#E9EEFB" />
        <g transform="translate(96 262)"><path d="M60 0L210-64" stroke="#E9EEFB" strokeWidth="7" strokeLinecap="round" /><rect width="288" height="178" rx="22" fill="#D9583F" /><rect x="14" y="14" width="260" height="150" rx="14" fill="#F2E3CB" /><circle cx="86" cy="92" r="52" fill={INK} /><circle cx="86" cy="92" r="34" fill="#2B3A75" className="jr-beat" /><circle cx="86" cy="92" r="12" fill="#D9583F" /><path d="M162 46h92v36h-92z" fill={INK} /><path d="M206 46v36" stroke={RED} strokeWidth="5" /><circle cx="182" cy="118" r="17" fill="#D9583F" /><circle cx="234" cy="118" r="17" fill="#D9583F" /></g>
        {[[70, 210, 0], [180, 160, 1], [410, 320, 2]].map(([x, y, i]) => <g key={i} className="jr-note" style={{ animationDelay: i * 0.8 + "s" }} fill={[SUN, "#8FD0F5", PINK][i]}><ellipse cx={x} cy={y + 40} rx="15" ry="11" /><path d={`M${x + 10} ${y + 40}V${y - 14}l30 12v14l-22-9v38z`} /></g>)}
        <Case x={296} y={488} s={1} n={10} />
    </>,
    <>
        <rect width="480" height="600" fill="#B8604A" /><path d="M0 500h480v100H0z" fill="#7C3B2C" /><rect x="112" y="80" width="256" height="424" fill="#5E2A20" /><rect x="128" y="96" width="224" height="408" fill="#FFE3A6" /><path d="M128 504h224l70 96H58z" fill="#FFCF87" opacity=".75" />
        <path d="M128 96L52 130v420l76-46z" fill="#E7A66C" /><circle cx="70" cy="330" r="8" fill={INK} />
        <Guy x={240} y={216} s={1.85} c={BLUE} k={2} /><path d="M196 374q-24 16-24 50M284 374q24 16 24 50" stroke={BLUE} strokeWidth="25" fill="none" strokeLinecap="round" />
        <rect x="178" y="404" width="124" height="62" rx="10" fill={W} stroke={INK} strokeWidth="5" /><path d="M172 404h136" stroke={RED} strokeWidth="13" strokeLinecap="round" /><Steam x={230} y={388} c="#FFF8E8" /><path d="M229 224q11 9 22 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
        <Case x={318} y={490} s={1} n={11} />
    </>,
    <>
        <rect width="480" height="600" fill="#5E8BF0" /><rect y="250" width="480" height="180" fill="#FFB38F" /><circle cx="240" cy="420" r="120" fill="#FFE08A" /><path d="M0 420q130-40 250-6t230-16v202H0z" fill="#16308F" /><path d="M150 600l70-176h40l70 176z" fill="#2B3A75" /><path d="M240 430v170" stroke={W} strokeWidth="7" strokeDasharray="22 20" />
        <g className="jr-plane"><g transform="translate(120 90) rotate(-14) scale(9)"><path d={PLANE} fill={W} /></g></g>
        <g className="jr-cloud" fill={W} opacity=".9"><ellipse cx="90" cy="290" rx="58" ry="17" /><ellipse cx="112" cy="276" rx="32" ry="20" /></g>
        <Case x={176} y={454} s={1.32} n={12} /><g transform="translate(332 440) rotate(14)"><rect width="104" height="54" rx="6" fill={W} /><path d="M0 6a6 6 0 0 1 6-6h66v16H0z" fill={RED} /><path d="M72 0v54" stroke="#AAB8DC" strokeWidth="3" strokeDasharray="3 5" /><path d="M10 28h48M10 40h30" stroke={INK} strokeWidth="5" /></g>
    </>,
]

interface Props { jobsId?: string; seconds?: number; scroll?: boolean; style?: React.CSSProperties }

/**
 * The ups and downs of studying abroad, as a ride
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 */
export default function JourneyRide({ jobsId = "jobs", seconds = 7, scroll = true, style }: Props) {
    const sc = scroll && RenderTarget.current() !== RenderTarget.canvas
    const [ride, setRide] = React.useState(sc) // true while scrolling drives the suitcase
    const [vh, setVh] = React.useState(900)
    const root = React.useRef<HTMLDivElement>(null)
    const [at, setAt] = React.useState(0)
    const [pos, setPos] = React.useState(0)
    const [play, setPlay] = React.useState(false)
    const [w, setW] = React.useState(1080)
    const track = React.useRef<HTMLDivElement>(null)
    const posRef = React.useRef(0)
    const touch = React.useRef<number | null>(null)
    const s = STOPS[at]

    React.useEffect(() => {
        if (!track.current) return
        const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width) || 1080))
        ro.observe(track.current)
        return () => ro.disconnect()
    }, [])

    // scrolling moves the suitcase, with a rest at every stop
    React.useEffect(() => {
        if (!sc) { setRide(false); return }
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)"), low = window.matchMedia("(max-height: 599px)")
        let id = 0, near = false
        const on = () => !calm.matches && !low.matches
        const size = () => { setVh(window.innerHeight); setRide(on()) }
        const frame = () => {
            id = 0
            if (!near || !on() || !root.current) return
            const r = root.current.getBoundingClientRect()
            const u = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight))) * (N - 1)
            const i = Math.min(N - 2, Math.floor(u)), f = Math.min(1, Math.max(0, (u - i - 0.3) / 0.4)), to = i + f * f * (3 - 2 * f)
            const d = to - posRef.current
            if (d) { posRef.current = Math.abs(d) < 0.002 ? to : posRef.current + d * 0.16; setPos(posRef.current); setAt(Math.round(posRef.current)) }
            id = requestAnimationFrame(frame)
        }
        size()
        const io = new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near && !id) id = requestAnimationFrame(frame) })
        if (root.current) io.observe(root.current)
        window.addEventListener("resize", size)
        calm.addEventListener("change", size)
        return () => { cancelAnimationFrame(id); id = -1; io.disconnect(); window.removeEventListener("resize", size); calm.removeEventListener("change", size) }
    }, [sc])

    // without scrolling, the suitcase rides to the chosen stop
    React.useEffect(() => {
        if (ride) return
        const a = posRef.current, d = at - a
        if (!d) return
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { posRef.current = at; setPos(at); return }
        const ms = Math.min(1600, 700 + Math.abs(d) * 160), t0 = performance.now()
        let id = 0
        const go = (t: number) => {
            const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
            posRef.current = k === 1 ? at : a + d * e
            setPos(posRef.current)
            if (k < 1) id = requestAnimationFrame(go)
        }
        id = requestAnimationFrame(go)
        return () => cancelAnimationFrame(id)
    }, [at, ride])

    React.useEffect(() => {
        if (!play) return
        if (at === N - 1) { setPlay(false); return }
        const t = setTimeout(() => setAt(at + 1), (s.help ? seconds + 4 : seconds) * 1000)
        return () => clearTimeout(t)
    }, [play, at, seconds, s.help])

    const H = w < 620 ? (ride ? 104 : 140) : ride ? Math.max(110, Math.min(220, Math.round(vh * 0.2))) : 220, pad = w < 620 ? 14 : 44
    const X = (p: number) => pad + (p / (N - 1)) * (w - pad * 2)
    const Y = (p: number) => {
        const i = Math.min(N - 2, Math.max(0, Math.floor(p))), f = p - i, u = STOPS[i].up + (STOPS[i + 1].up - STOPS[i].up) * (1 - Math.cos(f * Math.PI)) / 2
        return 44 + (1 - u / 100) * (H - 60)
    }
    const pts = React.useMemo(() => Array.from({ length: (N - 1) * 12 + 1 }, (_, i) => `${X(i / 12).toFixed(1)} ${Y(i / 12).toFixed(1)}`), [w, H])
    const tilt = Math.atan2(Y(Math.min(N - 1, pos + 0.05)) - Y(Math.max(0, pos - 0.05)), X(pos + 0.05) - X(pos - 0.05)) * 57.3
    const move = (n: number) => {
        if (ride && root.current) {
            const r = root.current.getBoundingClientRect()
            window.scrollTo({ top: window.scrollY + r.top + (r.height - window.innerHeight) * (n / (N - 1)), behavior: "smooth" })
            return
        }
        setPlay(false); setAt(Math.max(0, Math.min(N - 1, n)))
    }
    const feet = Math.round((STOPS[at].up * 380) / 100) * 100

    return (
        <div ref={root} className={"jr" + (sc ? " sc" : "") + (at ? " past" : "")} style={{ ...style, width: "100%", background: s.bg, color: s.fg, ["--fg" as any]: s.fg, ["--bg" as any]: s.bg }}
            onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
            onTouchEnd={(e) => { if (ride || touch.current === null) return; const d = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(d) > 60) move(at + (d < 0 ? 1 : -1)) }}>
            <style>{CSS}</style>
            <div className="in">
                <div className="head"><h2>Between the flight and the job</h2><p>Moving abroad goes up and down. {ride ? "Keep scrolling to take the ride." : "Take the ride, or pick a stop."}</p></div>
                <div className="mid">
                    <div className="say" aria-live={play || ride ? "off" : "polite"}>
                        <p className="alt">{s.name}, {feet < 2000 ? "on the ground" : `${feet.toLocaleString("en-US")} feet up`}</p>
                        <h3 key={"t" + at}>{s.title}</h3>
                        <p className="txt" key={"p" + at}>{s.text}</p>
                        {s.help && <p className="help">If this is where you are, tell one person today. Your campus counseling center can help. In the US, you can call or text <a href="https://988lifeline.org" target="_blank" rel="noopener noreferrer">988</a> at any hour.</p>}
                    </div>
                    <div className="win"><svg viewBox="0 0 480 600" aria-hidden="true" key={at}>{SCENES[at]}</svg></div>
                </div>
                <div className="acts">
                    {!ride && <><button type="button" className="go" onClick={() => { if (!play && at === N - 1) setAt(0); setPlay(!play) }}>{play ? "Pause" : at === N - 1 ? "Ride again" : "Take the ride"}</button>
                    <button type="button" onClick={() => move(at - 1)} disabled={at === 0}>Back</button>
                    <button type="button" onClick={() => move(at + 1)} disabled={at === N - 1}>Next</button></>}
                    {s.last && <a href={"#" + jobsId}>See today’s jobs</a>}
                    {ride && !s.last && <button type="button" onClick={() => root.current && window.scrollTo({ top: window.scrollY + root.current.getBoundingClientRect().bottom, behavior: "auto" })}>Skip the ride</button>}
                </div>
                <div className="track" ref={track} style={{ height: H + 46 }}>
                    <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true">
                        {Array.from({ length: Math.floor((w - pad * 2) / 18) + 1 }, (_, i) => { const p = (i * 18 / (w - pad * 2)) * (N - 1); return <path key={i} d={`M${pad + i * 18} ${Y(Math.min(p, N - 1)) + 4}V${H}`} stroke="var(--fg)" strokeWidth="2" opacity=".28" /> })}
                        <path d={"M" + pts.join("L")} fill="none" stroke="var(--fg)" strokeWidth="6" strokeLinejoin="round" />
                        <path d={`M0 ${H - 1}H${w}`} stroke="var(--fg)" strokeWidth="2" opacity=".5" />
                        <g transform={`translate(${X(pos)} ${Y(pos)}) rotate(${tilt})`}><Case x={-23} y={-39} s={w < 620 ? 0.4 : 0.46} rim n={Math.round(pos) + 1} /></g>
                    </svg>
                    {STOPS.map((t, i) => (
                        <button type="button" key={i} className="stop" aria-current={i === at ? "step" : undefined} aria-label={t.name} style={{ left: X(i), top: H - 2, width: Math.min(88, (w - pad * 2) / (N - 1)) }} onClick={() => move(i)}><i /><span>{t.name}</span></button>
                    ))}
                </div>
            </div>
        </div>
    )
}

const CSS = `
.jr{container-type:inline-size;box-sizing:border-box;font-family:"Familjen Grotesk",sans-serif;transition:background-color .8s,color .5s;overflow:clip}
.jr *{box-sizing:border-box;margin:0}
.jr .in{max-width:1160px;margin:0 auto;padding:110px 40px 56px}
.jr h2,.jr h3{font-family:"Big Shoulders",sans-serif;font-weight:800;text-wrap:balance}
.jr h2{font-size:84px;line-height:.92}
.jr .head p{font-size:23px;line-height:1.4;margin-top:12px}
.jr .mid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:72px;align-items:center;margin-top:36px;min-height:470px}
.jr .alt{font-weight:600;font-size:18px;font-variant-numeric:tabular-nums}
.jr h3{font-size:62px;line-height:.95;margin:12px 0 18px;animation:jr-in .6s both}
.jr .txt{font-size:24px;line-height:1.42;max-width:560px;text-wrap:pretty;animation:jr-in .6s .12s both}
.jr .help{font-size:18px;line-height:1.45;max-width:560px;margin-top:22px;padding:16px 18px;border:2px solid currentColor;border-radius:6px}
.jr .help a{color:inherit;font-weight:600;text-underline-offset:3px}
.jr .win{width:340px;aspect-ratio:4/5;border-radius:44%/36%;border:15px solid #fff;box-shadow:0 0 0 3px rgba(16,27,77,.18),0 26px 50px -16px rgba(8,14,50,.5);overflow:hidden;background:var(--bg)}
.jr .win svg{display:block;width:100%;height:100%;animation:jr-fade .7s both}
.jr .acts{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0 14px}
.jr .acts button,.jr .acts a{font:600 17px/1 "Familjen Grotesk",sans-serif;min-height:52px;padding:0 22px;border-radius:4px;border:2px solid var(--fg);background:none;color:var(--fg);cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}
.jr .acts .go,.jr .acts a{background:var(--fg);color:var(--bg)}
.jr .acts button:disabled{opacity:.45;cursor:default}
.jr :focus-visible{outline:3px solid currentColor;outline-offset:3px}
.jr .track{position:relative}
.jr .track>svg{display:block;overflow:visible}
.jr .stop{position:absolute;transform:translateX(-50%);height:46px;border:0;background:none;color:var(--fg);cursor:pointer;padding:8px 2px 0;font:400 14px/1.15 "Familjen Grotesk",sans-serif;display:flex;flex-direction:column;align-items:center;gap:6px}
.jr .stop i{width:11px;height:11px;flex:none;border-radius:50%;border:2px solid var(--fg);background:var(--bg)}
.jr .stop[aria-current] i{background:var(--fg)}.jr .stop[aria-current]{font-weight:600}
.jr .stop:hover i{background:var(--fg)}
@keyframes jr-in{from{opacity:0;transform:translateY(16px)}}
@keyframes jr-fade{from{opacity:.35;transform:scale(1.06)}}
@keyframes jr-fly{from{transform:translate(-26px,16px)}to{transform:translate(22px,-14px)}}
@keyframes jr-drift{from{transform:translateX(-14px)}to{transform:translateX(34px)}}
@keyframes jr-wave{from{transform:rotate(-12deg)}to{transform:rotate(16deg)}}
@keyframes jr-up{from{transform:translateY(8px);opacity:.25}50%{opacity:.8}to{transform:translateY(-10px);opacity:.1}}
@keyframes jr-blink{50%{opacity:.35}}
@keyframes jr-rain{from{transform:translateY(-12px)}to{transform:translateY(14px)}}
@keyframes jr-road{to{stroke-dashoffset:-50}}
@keyframes jr-beat{50%{transform:scale(1.1)}}
.jr-plane{animation:jr-fly 7s ease-in-out infinite alternate}.jr-cloud{animation:jr-drift 9s ease-in-out infinite alternate}.jr-wave{animation:jr-wave .7s ease-in-out infinite alternate}.jr-steam{animation:jr-up 2.4s ease-in-out infinite}.jr-note{animation:jr-up 3s ease-in-out infinite}.jr-blink{animation:jr-blink 2.4s infinite}.jr-glow{animation:jr-blink 4s infinite}.jr-rain{animation:jr-rain .7s linear infinite}.jr-road{animation:jr-road .7s linear infinite reverse}.jr-beat{animation:jr-beat .8s infinite;transform-box:fill-box;transform-origin:center}.jr-mail{animation:jr-in .5s 1.2s both}
@container (max-width:1000px){.jr h2{font-size:68px}.jr h3{font-size:50px}.jr .txt{font-size:21px}.jr .mid{grid-template-columns:minmax(0,1fr) 270px;gap:40px;min-height:400px}.jr .win{width:270px;border-width:12px}.jr .stop span{font-size:12px}}
@container (max-width:640px){
.jr .in{padding:76px 20px 40px}.jr h2{font-size:50px}.jr .head p{font-size:19px}
.jr .mid{display:flex;flex-direction:column-reverse;align-items:flex-start;justify-content:flex-end;gap:26px;min-height:0}
.jr .win{width:216px;align-self:center;border-width:10px}.jr .say{min-height:248px}.jr h3{font-size:44px;margin:8px 0 12px}.jr .txt{font-size:19px}.jr .help{font-size:17px}
.jr .stop span{display:none}.jr .acts button,.jr .acts a{padding:0 18px}}
.jr.sc{height:calc(100vh + 660vh)}
.jr.sc .in{position:sticky;top:0;height:100vh;height:100svh;padding:clamp(24px,5vh,56px) 40px 14px;display:flex;flex-direction:column}
.jr.sc h2{font-size:min(84px,9vh)}.jr.sc .head p{margin-top:6px;font-size:min(23px,2.8vh)}
.jr.sc .mid{flex:1;min-height:0;margin-top:0;grid-template-columns:minmax(0,1fr) auto}
.jr.sc .win{width:auto;height:min(47vh,470px)}
.jr.sc h3{font-size:min(66px,7.6vh)}.jr.sc .txt{font-size:min(25px,3vh)}
.jr.sc .acts{margin:10px 0 6px}.jr.sc .acts button{border-color:transparent;padding:0;min-height:44px;text-decoration:underline;text-underline-offset:4px}
@media (max-height:720px){.jr.sc .help{font-size:15px;line-height:1.35;margin-top:10px;padding:9px 13px;max-width:620px}.jr.sc h3{margin:6px 0 8px}}
@container (max-width:640px){.jr.sc .in{padding:26px 20px 8px}.jr.sc h2{font-size:42px}.jr.sc .head p{font-size:17px}.jr.sc.past .head{display:none}
.jr.sc .mid{justify-content:center;gap:16px}.jr.sc .win{width:auto;height:33svh}.jr.sc:not(.past) .win{height:26svh}.jr.sc .say{min-height:0;width:100%}.jr.sc h3{font-size:40px}.jr.sc .txt{font-size:18px}.jr.sc .help{font-size:15.5px;margin-top:12px;padding:11px 13px}}
@media (prefers-reduced-motion:reduce),(max-height:599px){.jr.sc{height:auto}.jr.sc .in{position:static;height:auto}.jr.sc .win{width:260px;height:auto}.jr.sc .acts button{border-color:var(--fg);padding:0 22px;text-decoration:none}}
@media (prefers-reduced-motion:reduce){.jr,.jr *{animation:none!important;transition:none!important}}
`

addPropertyControls(JourneyRide, {
    scroll: { type: ControlType.Boolean, title: "Scroll to ride", defaultValue: true },
    jobsId: { type: ControlType.String, title: "Jobs section", defaultValue: "jobs" },
    seconds: { type: ControlType.Number, title: "Seconds", defaultValue: 7, min: 3, max: 20, step: 1 },
})
