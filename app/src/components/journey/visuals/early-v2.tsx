import React from "react";
import { m, useTransform } from "motion/react";
import { Appear, Draw, GlowPulse, Label, ParallaxLayer, Person, PhotoReveal, Sparkles, type P } from "../kit";

const ACCENT = "text-brand-600";

/** 01 · Kolkata → Bangalore: enhanced with parallax layers and warmer palette. */
export function NewCity({ p }: { p: P }) {
  return (
    <>
      <defs>
        <pattern id="jr-dots2" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" className="fill-muted-foreground/20" stroke="none" />
        </pattern>
        <clipPath id="jr-city2">
          <circle cx="170" cy="262" r="70" />
        </clipPath>
        <radialGradient id="jr-warm-glow" cx="170" cy="262" r="90" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F59E0B" stopOpacity="0.15" />
          <stop offset="1" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="480" height="360" fill="url(#jr-dots2)" stroke="none" />

      {/* Kolkata city silhouette — parallax background */}
      <ParallaxLayer p={p} rate={0.3}>
        <Appear p={p} from={0} to={0.08} dy={0}>
          <g className="text-foreground/10" strokeWidth={1}>
            <path d="M340 100 V70 H355 V85 H365 V60 H380 V100" />
            <path d="M385 100 V80 H395 V65 H405 V100" />
          </g>
        </Appear>
      </ParallaxLayer>

      {/* Kolkata label */}
      <Appear p={p} from={0} to={0.06}>
        <circle cx="372" cy="92" r="7" className="fill-card" />
        <circle cx="372" cy="92" r="3" className="fill-current" stroke="none" />
        <Label x={386} y={86} size={14}>Kolkata</Label>
      </Appear>

      {/* the route — thicker, branded */}
      <g className={ACCENT}>
        <Draw p={p} from={0.05} to={0.45} strokeWidth={3.5} d="M372 92 C 330 140, 262 130, 238 188 S 192 236, 170 262" />
      </g>

      <Sparkles area={[200, 160, 120, 80]} count={5} className="text-brand-600/30" />

      {/* Bangalore resolves into a street map */}
      <Draw p={p} from={0.42} to={0.58} d="M240 262 A 70 70 0 1 1 100 262 A 70 70 0 1 1 240 262" />

      {/* warm glow around Bangalore */}
      <GlowPulse p={p} from={0.44} to={0.7} cx={170} cy={262} r={90} className="text-amber-500" />

      <Appear p={p} from={0.5} to={0.8} dy={0}>
        <g clipPath="url(#jr-city2)" strokeWidth={1.4} className="text-foreground/45">
          <path d="M100 236 L240 228 M96 268 L244 276 M104 300 L236 304" />
          <path d="M136 190 L128 334 M176 188 L182 336 M212 196 L206 330" />
          <path d="M108 206 L232 322 M120 330 L226 204" />
          <circle cx="170" cy="262" r="22" />
        </g>
      </Appear>

      {/* Bangalore dot */}
      <Appear p={p} from={0.44} to={0.54} className={ACCENT}>
        <circle cx="170" cy="262" r="6" className="fill-current" stroke="none" />
      </Appear>

      {/* Bangalore silhouette — parallax foreground */}
      <ParallaxLayer p={p} rate={-0.2}>
        <Appear p={p} from={0.52} to={0.66} dy={0}>
          <g className="text-foreground/8" strokeWidth={1}>
            <path d="M100 320 V290 H115 V275 H130 V290 H140 V310 H155 V280 H168 V320" />
            <path d="M176 320 V295 H190 V285 H200 V320" />
          </g>
        </Appear>
      </ParallaxLayer>

      <Appear p={p} from={0.5} to={0.62}>
        <Label x={250} y={318} size={14}>Bangalore</Label>
      </Appear>

      {/* searching for contacts — with pulse */}
      <Appear p={p} from={0.8} to={0.95} scale={0.6} className={ACCENT}>
        <circle cx="268" cy="214" r="13" className="fill-card" strokeWidth={2.5} />
        <path d="M277 223 L290 236" strokeWidth={3} />
      </Appear>

      <Appear p={p} from={0.02} to={0.12}>
        <Label x={32} y={48} size={13} className="text-muted-foreground">2003–04</Label>
      </Appear>
    </>
  );
}

/** 02 · A directory opens; real photo of Raj at the stall fades in as the centrepiece. */
export function FirstTable({ p }: { p: P }) {
  return (
    <>
      {/* the directory */}
      <Appear p={p} from={0} to={0.1}>
        <path d="M40 60 L130 52 L130 170 L40 178 Z" className="fill-yellow-300/70 dark:fill-yellow-400/40" />
        <path d="M130 52 L220 60 L220 178 L130 170 Z" className="fill-yellow-200/70 dark:fill-yellow-300/30" />
        <Label x={130} y={42} size={11} anchor="middle" weight={700} className="text-muted-foreground">DIRECTORY</Label>
      </Appear>

      {/* directory lines drawing */}
      <g strokeWidth={1.4} className="text-foreground/45">
        {[78, 94, 110, 126, 142, 158].map((y, i) => (
          <Draw key={y} p={p} from={0.1 + i * 0.025} to={0.16 + i * 0.025} d={`M52 ${y} L118 ${y - 6}`} />
        ))}
        {[80, 96, 112, 144, 160].map((y, i) => (
          <Draw key={y} p={p} from={0.12 + i * 0.025} to={0.18 + i * 0.025} d={`M142 ${y - 6} L208 ${y}`} />
        ))}
      </g>

      {/* the highlighted listing */}
      <Appear p={p} from={0.24} to={0.32} className={ACCENT}>
        <rect x="138" y="118" width="76" height="16" rx="4" strokeWidth={2} />
      </Appear>

      {/* connection line from listing to the stall */}
      <g className={ACCENT}>
        <Draw p={p} from={0.3} to={0.42} strokeWidth={2} d="M214 128 C 270 130, 300 160, 312 196" />
      </g>

      {/* Real photo: Raj at the stall — the emotional centrepiece */}
      <PhotoReveal
        p={p}
        from={0.38}
        to={0.58}
        href="/images/journey/first-table-raj-stall.webp"
        x={180}
        y={180}
        width={260}
        height={160}
        rx={10}
        rotate={-2}
        dy={20}
      />

      {/* caption */}
      <Appear p={p} from={0.6} to={0.72}>
        <Label x={310} y={352} anchor="middle" size={10} className="text-muted-foreground">
          Safina Plaza · Saturdays &amp; Sundays
        </Label>
      </Appear>

      <Sparkles area={[190, 185, 240, 150]} count={4} className="text-amber-500/30" />
    </>
  );
}

/** 03 · "Can you put our logo on these products?" — enhanced with spring entries. */
export function FirstOrder({ p }: { p: P }) {
  const Mark = ({ x, y }: { x: number; y: number }) => (
    <g transform={`translate(${x} ${y})`} className={ACCENT}>
      <circle r="12" className="fill-brand-600/15" />
      <rect x="-5" y="-5" width="10" height="10" rx="2" className="fill-current" stroke="none" />
    </g>
  );
  return (
    <>
      {/* speech bubble */}
      <Appear p={p} from={0} to={0.14}>
        <path d="M36 30 H300 a12 12 0 0 1 12 12 V88 a12 12 0 0 1 -12 12 H96 L70 120 L76 100 H36 a12 12 0 0 1 -12 -12 V42 a12 12 0 0 1 12 -12 Z" className="fill-card" />
        <Label x={168} y={60} anchor="middle" size={14}>"Can you put our logo</Label>
        <Label x={168} y={80} anchor="middle" size={14}>on these products?"</Label>
      </Appear>

      {/* pen stand */}
      <Appear p={p} from={0.1} to={0.22}>
        <path d="M92 178 L92 286 L162 286 L162 178" className="fill-card" />
        <ellipse cx="127" cy="178" rx="35" ry="9" className="fill-card" />
        <path d="M112 176 L104 136 M128 176 L130 128 M142 176 L154 140" />
      </Appear>

      {/* L folder */}
      <Appear p={p} from={0.14} to={0.26}>
        <path d="M196 160 L320 160 L320 292 L196 292 Z" className="fill-brand-600/10" />
        <path d="M196 160 L320 292" strokeWidth={1.2} className="text-foreground/40" />
      </Appear>

      {/* the logo lands — with glow */}
      <GlowPulse p={p} from={0.3} to={0.5} cx={127} cy={236} r={40} />
      <Appear p={p} from={0.3} to={0.42} scale={1.8} dy={0}>
        <Mark x={127} y={236} />
      </Appear>
      <Appear p={p} from={0.38} to={0.5} scale={1.8} dy={0}>
        <Mark x={286} y={196} />
      </Appear>

      {/* the order slip */}
      <Appear p={p} from={0.58} to={0.72} dx={20} dy={0}>
        <rect x="344" y="150" width="112" height="128" rx="8" className="fill-card" />
        <Label x={358} y={178} size={11} weight={700}>ORDER</Label>
        <Label x={358} y={204} size={11}>200 pen stands</Label>
        <Label x={358} y={224} size={11}>1,000 L folders</Label>
        <path d="M358 244 H440" strokeWidth={1.2} className="text-foreground/40" />
      </Appear>

      {/* DELIVERED stamp */}
      <Appear p={p} from={0.78} to={0.9} scale={1.7} dy={0} className={ACCENT}>
        <g transform="rotate(-12 400 300)">
          <rect x="350" y="284" width="104" height="32" rx="6" strokeWidth={2.5} />
          <Label x={402} y={306} anchor="middle" size={14} weight={700}>DELIVERED</Label>
        </g>
      </Appear>

      <Sparkles area={[340, 270, 120, 60]} count={5} className="text-green-500/40" />
    </>
  );
}

/** 04 · The REAL garage photo with animated shutter reveal. */
export function Garage({ p }: { p: P }) {
  const shutterY = useTransform(p, [0.14, 0.56], [0, -172], { clamp: true });
  const light = useTransform(p, [0.2, 0.62], [0, 1], { clamp: true });
  const photoO = useTransform(p, [0.04, 0.16], [0, 1], { clamp: true });
  return (
    <>
      <defs>
        <clipPath id="jr-door2">
          <rect x="140" y="150" width="200" height="172" />
        </clipPath>
        <clipPath id="jr-garage-photo">
          <rect x="20" y="20" width="440" height="310" rx="12" />
        </clipPath>
        <linearGradient id="jr-warm2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBBF24" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FB923C" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {/* Real photo of the building fades in as the background */}
      <m.g style={{ opacity: photoO }}>
        <image
          href="/images/journey/garage-house.webp"
          x="20"
          y="20"
          width="440"
          height="310"
          clipPath="url(#jr-garage-photo)"
          preserveAspectRatio="xMidYMid slice"
          opacity={0.35}
        />
      </m.g>

      {/* the house outline drawn over the photo */}
      <Draw p={p} from={0} to={0.14} strokeWidth={2.5} d="M96 322 L96 140 L240 72 L384 140 L384 322" />
      <Draw p={p} from={0.04} to={0.14} d="M60 322 L420 322" />

      {/* inside, revealed by the shutter */}
      <g clipPath="url(#jr-door2)">
        <m.rect x="140" y="150" width="200" height="172" fill="url(#jr-warm2)" stroke="none" style={{ opacity: light }} />
        <rect x="140" y="150" width="200" height="172" className="fill-muted/40" stroke="none" />
        <path d="M168 262 H300 M178 262 V312 M290 262 V312" strokeWidth={2.5} />
        <path d="M188 262 V250 H214 V262" className="fill-card" />
        <path d="M194 250 C 194 242, 208 242, 208 250" />
        <rect x="236" y="244" width="40" height="18" rx="2" className="fill-card" />
        <path d="M240 250 H272 M240 256 H272" strokeWidth={1.2} />
        <rect x="300" y="288" width="26" height="24" className="fill-brand-600/15" />
        <rect x="306" y="270" width="22" height="18" className="fill-card" />
        <circle cx="240" cy="176" r="8" className="fill-yellow-300" stroke="none" />
        <path d="M240 150 V168" strokeWidth={1.4} />
        {/* the shutter */}
        <m.g style={{ y: shutterY }}>
          <rect x="140" y="150" width="200" height="172" className="fill-card" />
          {Array.from({ length: 13 }).map((_, i) => (
            <path key={i} d={`M140 ${162 + i * 12.6} H340`} strokeWidth={1.2} className="text-foreground/40" />
          ))}
          <rect x="222" y="306" width="36" height="6" rx="3" className="fill-current" stroke="none" />
        </m.g>
      </g>
      <rect x="140" y="150" width="200" height="172" strokeWidth={2.5} />

      {/* 04.04.2004 — with glow pulse */}
      <GlowPulse p={p} from={0.6} to={0.85} cx={240} cy={44} r={80} />
      <Appear p={p} from={0.62} to={0.82} className={ACCENT}>
        <Label x={240} y={44} anchor="middle" size={30} weight={700}>04.04.2004</Label>
      </Appear>
      <Appear p={p} from={0.75} to={0.9}>
        <Label x={240} y={128} anchor="middle" size={11} weight={600} className="text-muted-foreground">MULTI MARKETING</Label>
      </Appear>

      <Sparkles area={[150, 155, 180, 150]} count={4} className="text-amber-400/30" />
    </>
  );
}

/** 05 · The missing "S", stitched through the night; morning arrives — enhanced drama. */
export function MissingS({ p }: { p: P }) {
  const night = useTransform(p, [0.3, 0.42, 0.76, 0.92], [0, 1, 1, 0], { clamp: true });
  const morning = useTransform(p, [0.78, 0.95], [0, 1], { clamp: true });
  const hand = useTransform(p, [0.38, 0.86], [0, 300], { clamp: true });
  const lensX = useTransform(p, [0.06, 0.28], [120, 0], { clamp: true });
  const lensY = useTransform(p, [0.06, 0.28], [90, 0], { clamp: true });
  const lensO = useTransform(p, [0.04, 0.1, 0.34, 0.42], [0, 1, 1, 0], { clamp: true });
  const times: Array<[string, number, number]> = [
    ["10:00 p.m.", 0.36, 0.5],
    ["2:30 a.m.", 0.52, 0.74],
    ["8:30 a.m.", 0.8, 1.01],
  ];
  return (
    <>
      <m.rect width="480" height="360" fill="#151a2b" stroke="none" style={{ opacity: night }} />
      <m.rect width="480" height="360" fill="#fde7c8" stroke="none" style={{ opacity: morning }} />

      {/* stars during night */}
      <m.g style={{ opacity: night }}>
        <path d="M70 46 a22 22 0 1 0 22 30 a17 17 0 1 1 -22 -30 Z" fill="#e5e7eb" stroke="none" />
        {/* extra stars */}
        {[[30, 30], [120, 20], [200, 35], [300, 25], [420, 50]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.2} fill="#e5e7eb" stroke="none">
            <animate attributeName="opacity" values="0.3;1;0.3" dur={`${1.5 + i * 0.3}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </m.g>
      <m.g style={{ opacity: morning }}>
        <circle cx="74" cy="62" r="18" fill="#f59e0b" stroke="none" />
        {/* sun rays */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <line
            key={angle}
            x1={74 + Math.cos(angle * Math.PI / 180) * 24}
            y1={62 + Math.sin(angle * Math.PI / 180) * 24}
            x2={74 + Math.cos(angle * Math.PI / 180) * 32}
            y2={62 + Math.sin(angle * Math.PI / 180) * 32}
            stroke="#f59e0b"
            strokeWidth={2}
          />
        ))}
      </m.g>

      {/* the T-shirt */}
      <path
        d="M184 74 L148 92 L112 128 L140 158 L160 142 L160 318 L320 318 L320 142 L340 158 L368 128 L332 92 L296 74 C 284 96, 196 96, 184 74 Z"
        fill="#fafafa"
        stroke="#52525b"
        strokeWidth={2.2}
      />
      <text x="230" y="196" fontSize="30" fontWeight={700} fill="#DA251C" stroke="none" style={{ fontFamily: "Poppins, sans-serif" }}>
        ervices
      </text>

      {/* the gap where the S belongs */}
      <Appear p={p} from={0} to={0.01} out={[0.66, 0.74]} dy={0}>
        <rect x="204" y="166" width="24" height="34" rx="3" stroke="#a1a1aa" strokeDasharray="4 4" strokeWidth={1.6} />
      </Appear>

      {/* the stitched S — enhanced with glow */}
      <Draw
        p={p}
        from={0.46}
        to={0.72}
        stroke="#DA251C"
        strokeWidth={4.5}
        d="M226 172 C 220 164, 207 166, 208 175 C 209 183, 225 182, 226 190 C 227 199, 213 202, 206 195"
      />

      {/* the magnifying glass finds the error */}
      <m.g style={{ x: lensX, y: lensY, opacity: lensO }}>
        <circle cx="216" cy="183" r="30" stroke="#3f3f46" strokeWidth={3} fill="#ffffff" fillOpacity={0.15} />
        <path d="M238 205 L262 229" stroke="#3f3f46" strokeWidth={5} />
      </m.g>

      {/* the clock */}
      <g transform="translate(410 66)">
        <circle r="28" fill="#ffffff" stroke="#52525b" strokeWidth={2} />
        <path d="M0 -20 V-24 M20 0 H24 M0 20 V24 M-20 0 H-24" stroke="#52525b" />
        <m.g style={{ rotate: hand }}>
          <circle r="28" stroke="none" fill="none" />
          <path d="M0 0 V-18" stroke="#DA251C" strokeWidth={2.5} />
        </m.g>
        <path d="M0 0 H12" stroke="#52525b" strokeWidth={2.5} />
      </g>
      {times.map(([t, a, b]) => (
        <Appear key={t} p={p} from={a} to={a + 0.04} out={[b - 0.04, b]} dy={6}>
          <text x="410" y="122" textAnchor="middle" fontSize="13" fontWeight={600} fill="#a1a1aa" stroke="none" style={{ fontFamily: "Poppins, sans-serif" }}>
            {t}
          </text>
        </Appear>
      ))}

      <Appear p={p} from={0.9} to={0.99}>
        <g transform="translate(240 344)">
          <rect x="-90" y="-20" width="180" height="28" rx="14" fill="#16a34a" stroke="none" />
          <text x="0" y="-1" textAnchor="middle" fontSize="12" fontWeight={600} fill="#ffffff" stroke="none" style={{ fontFamily: "Poppins, sans-serif" }}>
            Ready before the event
          </text>
        </g>
      </Appear>
    </>
  );
}

/** 06 · One T-shirt multiplies; team photo fades in as the growth payoff. */
export function Many({ p }: { p: P }) {
  const tee = (x: number, y: number, s: number) =>
    `M${x - 10 * s} ${y - 14 * s} L${x - 20 * s} ${y - 8 * s} L${x - 24 * s} ${y} L${x - 16 * s} ${y + 4 * s} L${x - 16 * s} ${y + 22 * s} L${x + 16 * s} ${y + 22 * s} L${x + 16 * s} ${y + 4 * s} L${x + 24 * s} ${y} L${x + 20 * s} ${y - 8 * s} L${x + 10 * s} ${y - 14 * s} C ${x + 6 * s} ${y - 8 * s}, ${x - 6 * s} ${y - 8 * s}, ${x - 10 * s} ${y - 14 * s} Z`;
  const grid: Array<[number, number]> = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) grid.push([112 + c * 64, 80 + r * 54]);
  return (
    <>
      {/* single T-shirt → multiplies */}
      <Appear p={p} from={0} to={0.1} out={[0.18, 0.26]} dy={0} scale={0.8}>
        <path d={tee(240, 140, 2.6)} className="fill-brand-600/15 text-brand-600" stroke="currentColor" strokeWidth={2.5} />
      </Appear>
      {grid.map(([x, y], i) => (
        <Appear key={i} p={p} from={0.2 + i * 0.022} to={0.26 + i * 0.022} dy={0} scale={0.4}>
          <path d={tee(x, y, 1)} className={i === 7 ? "fill-brand-600/25 text-brand-600" : "fill-card"} stroke="currentColor" />
        </Appear>
      ))}

      {/* the office grows */}
      <Draw p={p} from={0.52} to={0.66} strokeWidth={2.5} d="M40 336 L40 40 L440 40 L440 336" />
      <Appear p={p} from={0.6} to={0.68}>
        <path d="M40 236 H440" strokeWidth={1.2} className="text-foreground/30" />
        <Label x={56} y={62} size={11} weight={600} className="text-muted-foreground">OFFICE</Label>
      </Appear>

      {/* Real team photo — 20th anniversary, the team payoff */}
      <PhotoReveal
        p={p}
        from={0.68}
        to={0.86}
        href="/images/journey/many-team-20th.webp"
        x={70}
        y={245}
        width={340}
        height={80}
        rx={8}
        rotate={1}
        dy={14}
      />

      {/* person silhouettes on top */}
      {[110, 175, 240, 305, 370].map((x, i) => (
        <Appear key={x} p={p} from={0.72 + i * 0.04} to={0.8 + i * 0.04}>
          <Person x={x} y={234} s={1.15} className={i === 2 ? "text-brand-600" : undefined} />
        </Appear>
      ))}

      <Sparkles area={[60, 50, 360, 180]} count={5} className="text-brand-600/25" />
    </>
  );
}

/** 07 · "Multi Marketing" morphs into BIGGIFT; real BIGGIFT stall photo slides in. */
export function NewName({ p }: { p: P }) {
  const oldO = useTransform(p, [0.04, 0.12, 0.36, 0.46], [0, 1, 1, 0], { clamp: true });
  const oldY = useTransform(p, [0.36, 0.46], [0, -24], { clamp: true });
  return (
    <>
      {/* "Multi Marketing" text — fades out */}
      <m.g style={{ opacity: oldO, y: oldY }}>
        <Label x={240} y={150} anchor="middle" size={38} weight={600}>Multi Marketing</Label>
      </m.g>

      {/* confusion label */}
      <Appear p={p} from={0.16} to={0.24} out={[0.34, 0.42]}>
        <Label x={240} y={196} anchor="middle" size={15} className="text-muted-foreground italic">"multi-level marketing?"</Label>
        <g className={ACCENT}>
          <Draw p={p} from={0.28} to={0.36} strokeWidth={2.5} d="M150 191 H330" />
        </g>
      </Appear>

      {/* BIGGIFT logo reveal */}
      <GlowPulse p={p} from={0.44} to={0.7} cx={240} cy={130} r={70} />
      <Appear p={p} from={0.44} to={0.58} scale={0.85} dy={0}>
        <image href="/images/big_gift_tm.svg" x="168" y="70" width="144" height="118" />
      </Appear>

      {/* Real photo: First BIGGIFT stall — the brand made real */}
      <PhotoReveal
        p={p}
        from={0.56}
        to={0.74}
        href="/images/journey/new-name-biggift-stall.webp"
        x={60}
        y={196}
        width={360}
        height={140}
        rx={10}
        rotate={-1}
        dy={18}
      />

      <Appear p={p} from={0.78} to={0.9}>
        <rect x="210" y={348} width="60" height="26" rx="13" className="fill-muted" stroke="none" />
        <Label x={240} y={366} anchor="middle" size={13} weight={600}>2007</Label>
      </Appear>
    </>
  );
}
