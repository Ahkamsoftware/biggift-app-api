import React from "react";
import { m, useTransform } from "motion/react";
import { Appear, Draw, GlowPulse, Label, ParallaxLayer, Person, PhotoReveal, Sparkles, type P } from "../kit";
import { processSteps } from "../data";

const ACCENT = "text-brand-600";

/** 08 · Exhibition stall fills with REAL crowd photo. */
export function Visibility({ p }: { p: P }) {
  const typed = useTransform(p, [0.04, 0.18], [1, 0], { clamp: true });
  return (
    <>
      {/* directory search */}
      <Appear p={p} from={0} to={0.06}>
        <rect x="70" y="22" width="340" height="34" rx="17" className="fill-card" />
        <circle cx="92" cy="39" r="7" />
        <path d="M97 44 L103 50" />
        <Label x={110} y={44} size={13}>corporate gifts</Label>
        <m.rect x="108" y="28" width="130" height="22" className="fill-card" stroke="none" style={{ scaleX: typed, originX: 1 }} />
      </Appear>

      {/* search results */}
      {[0, 1, 2].map((i) => (
        <Appear key={i} p={p} from={0.18 + i * 0.05} to={0.24 + i * 0.05} dy={8}>
          <rect
            x="70"
            y={66 + i * 28}
            width="340"
            height="22"
            rx="6"
            className={i === 0 ? "fill-brand-600/10 text-brand-600" : "fill-muted/60 text-foreground/30"}
            stroke="currentColor"
            strokeWidth={i === 0 ? 2 : 1}
          />
          {i === 0 ? (
            <g className={ACCENT}>
              <Label x={84} y={81} size={11} weight={700}>BIGGIFT</Label>
              <Label x={146} y={81} size={11} className="text-foreground/70">Corporate gifting · Bangalore</Label>
            </g>
          ) : (
            <path d={`M84 ${77 + i * 28} H${220 - i * 40}`} strokeWidth={1.2} className="text-foreground/30" />
          )}
        </Appear>
      ))}

      {/* the exhibition hall outline */}
      <g strokeWidth={1.4} className="text-foreground/40">
        <Draw p={p} from={0.38} to={0.52} d="M20 356 L196 196 M460 356 L284 196 M196 196 H284" />
        <Draw p={p} from={0.42} to={0.54} d="M62 318 L62 270 L104 236 L104 280 M418 318 L418 270 L376 236 L376 280" />
      </g>

      {/* Real photo: the crowded expo stall — replaces SVG silhouettes */}
      <PhotoReveal
        p={p}
        from={0.52}
        to={0.72}
        href="/images/journey/visibility-expo-crowd.webp"
        x={80}
        y={196}
        width={320}
        height={150}
        rx={10}
        rotate={1}
        dy={20}
      />

      <Sparkles area={[100, 200, 280, 130]} count={6} className="text-amber-500/30" />
    </>
  );
}

/** 09 · The line breaks and bends — enhanced with emotional colour shifts. */
export function Difficult({ p }: { p: P }) {
  const breakGlow = useTransform(p, [0.16, 0.26, 0.5, 0.56], [0, 0.2, 0.2, 0], { clamp: true });
  const lessons: Array<[string, number, number, number]> = [
    ["verify", 96, 236, 0.16],
    ["take responsibility", 212, 312, 0.38],
    ["protect trust", 372, 262, 0.58],
    ["rebuild", 436, 150, 0.78],
  ];
  return (
    <>
      {/* emotional red glow at the break point */}
      <m.circle cx={180} cy={236} r={60} fill="#ef4444" stroke="none" style={{ opacity: breakGlow }} />

      <Draw p={p} from={0} to={0.18} strokeWidth={3} d="M28 290 C 80 280, 130 262, 172 240" />

      {/* the break — more dramatic */}
      <Appear p={p} from={0.18} to={0.24} dy={0}>
        <path d="M178 232 L186 244 M188 230 L182 222" strokeWidth={2.5} className="text-red-500/70" />
        <path d="M174 236 L190 236" strokeWidth={1.4} className="text-red-500/50" strokeDasharray="3 3" />
      </Appear>

      <g className="text-foreground/50">
        <Draw p={p} from={0.24} to={0.44} strokeWidth={3} d="M196 250 C 214 270, 232 300, 252 298 C 268 296, 274 282, 286 276" />
      </g>

      {/* a quiet pause — with breathing animation */}
      <Appear p={p} from={0.44} to={0.52} dy={0} scale={0.3}>
        <circle cx="286" cy="276" r="7" className="fill-card" strokeWidth={2.5} />
        <circle cx="286" cy="276" r="12" stroke="currentColor" strokeWidth={1} opacity={0.3}>
          <animate attributeName="r" values="12;18;12" dur="2.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.3;0;0.3" dur="2.5s" repeatCount="indefinite" />
        </circle>
      </Appear>

      {/* the recovery line — bold, branded */}
      <g className={ACCENT}>
        <Draw p={p} from={0.54} to={0.92} strokeWidth={3.5} d="M286 276 C 310 262, 320 220, 350 190 C 380 160, 410 120, 452 70" />
      </g>

      {lessons.map(([t, x, y, at]) => (
        <Appear key={t} p={p} from={at} to={at + 0.08}>
          <Label x={x} y={y} anchor="middle" size={12} weight={600} className="text-muted-foreground">
            {t}
          </Label>
        </Appear>
      ))}

      <Sparkles area={[380, 80, 80, 100]} count={4} className="text-brand-600/30" />
    </>
  );
}

/** 10 · Gift box through eight stages — enhanced with parallax track and particles. */
export function Process({ p }: { p: P }) {
  const n = processSteps.length;
  const at = (i: number) => 0.06 + (i / (n - 1)) * 0.82;
  const boxX = useTransform(p, [at(0), at(n - 1)], [0, 360], { clamp: true });
  const xOf = (i: number) => 60 + (i / (n - 1)) * 360;
  return (
    <>
      {/* current stage label */}
      {processSteps.map((s, i) => (
        <Appear
          key={s}
          p={p}
          from={at(i) - 0.05}
          to={at(i)}
          out={i < n - 1 ? [at(i) + 0.05, at(i) + 0.09] : undefined}
          dy={8}
        >
          <Label x={240} y={58} anchor="middle" size={11} weight={600} className="text-muted-foreground">
            {`STAGE ${i + 1} OF ${n}`}
          </Label>
          <Label x={240} y={88} anchor="middle" size={22} weight={600}>
            {s}
          </Label>
        </Appear>
      ))}

      {/* the track — enhanced with gradient */}
      <ParallaxLayer p={p} rate={0.15}>
        <path d="M60 292 H420" strokeWidth={2} className="text-foreground/20" />
        <path d="M56 288 L56 296 M424 288 L424 296" strokeWidth={1.4} className="text-foreground/30" />
      </ParallaxLayer>

      {processSteps.map((s, i) => (
        <g key={s}>
          <circle cx={xOf(i)} cy={292} r={6} className="fill-card" strokeWidth={1.6} />
          <Appear p={p} from={at(i) - 0.02} to={at(i)} dy={0} className={ACCENT}>
            <circle cx={xOf(i)} cy={292} r={6} className="fill-current" stroke="none" />
          </Appear>
          <Label x={xOf(i)} y={318} anchor="middle" size={11} weight={600} className="text-muted-foreground">
            {i + 1}
          </Label>
        </g>
      ))}

      {/* the box, building up */}
      <m.g style={{ x: boxX }}>
        <g transform="translate(60 0)">
          <Appear p={p} from={at(1) - 0.02} to={at(1)} dy={14}>
            <rect x="-14" y="196" width="28" height="34" rx="4" className="fill-brand-600/20 text-brand-600" stroke="currentColor" />
          </Appear>
          <Appear p={p} from={at(2) - 0.02} to={at(2)} scale={0.5} dy={0}>
            <g className="text-green-600">
              <circle cx="40" cy="206" r="10" className="fill-card" stroke="currentColor" />
              <path d="M35 206 L39 210 L46 202" stroke="currentColor" />
            </g>
          </Appear>
          <rect x="-36" y="224" width="72" height="50" rx="4" className="fill-card" strokeWidth={2.2} />
          <Appear p={p} from={at(3) - 0.02} to={at(3)} scale={1.6} dy={0} className={ACCENT}>
            <circle cx="0" cy="249" r="9" className="fill-brand-600/15" />
            <rect x="-4" y="245" width="8" height="8" rx="1.5" className="fill-current" stroke="none" />
          </Appear>
          <Appear p={p} from={at(4) - 0.03} to={at(4)} out={[at(4) + 0.04, at(4) + 0.07]} dy={0}>
            <path d="M-70 230 L-44 244 M-70 268 L-44 256 M70 230 L44 244" strokeWidth={1.4} className="text-foreground/40" strokeDasharray="3 4" />
          </Appear>
          <Appear p={p} from={at(5) - 0.02} to={at(5)} scale={0.5} dy={0}>
            <g className="text-green-600">
              <rect x="-28" y="160" width="56" height="20" rx="10" className="fill-green-600" stroke="none" />
              <text x="0" y="174" textAnchor="middle" fontSize="10" fontWeight={700} fill="#fff" stroke="none" style={{ fontFamily: "Poppins, sans-serif" }}>
                QC ✓
              </text>
            </g>
          </Appear>
          <Appear p={p} from={at(6) - 0.03} to={at(6)} dy={-20}>
            <rect x="-40" y="212" width="80" height="14" rx="3" className="fill-card" strokeWidth={2.2} />
            <g className={ACCENT}>
              <path d="M0 212 V274" strokeWidth={4} />
              <path d="M0 212 C -14 196, -24 206, -10 212 M0 212 C 14 196, 24 206, 10 212" strokeWidth={3} />
            </g>
          </Appear>
          <Appear p={p} from={at(7) - 0.02} to={at(7)} dx={10} dy={0}>
            <path d="M-56 236 H-44 M-62 250 H-46 M-56 264 H-44" strokeWidth={2} className="text-foreground/40" />
          </Appear>
        </g>
      </m.g>

      <Sparkles area={[200, 150, 160, 80]} count={4} className="text-green-500/30" />
    </>
  );
}

/** 11 · Two lines merge — real photo of Dinesh & Raj as the partnership payoff. */
export function We({ p }: { p: P }) {
  return (
    <>
      {/* names */}
      <Appear p={p} from={0} to={0.08}>
        <circle cx="44" cy="80" r="6" className="fill-card" />
        <Label x={44} y={58} anchor="middle" size={14} weight={600}>Raj</Label>
        <circle cx="436" cy="80" r="6" className="fill-card" />
        <Label x={436} y={58} anchor="middle" size={14} weight={600}>Dinesh</Label>
      </Appear>

      {/* converging lines */}
      <Draw p={p} from={0.06} to={0.46} strokeWidth={3} d="M44 86 C 60 170, 180 170, 236 220" />
      <Draw p={p} from={0.06} to={0.46} strokeWidth={3} d="M436 86 C 420 170, 300 170, 244 220" />

      {/* merge glow */}
      <GlowPulse p={p} from={0.42} to={0.6} cx={240} cy={220} r={50} />

      {/* combined line */}
      <g className={ACCENT}>
        <Draw p={p} from={0.46} to={0.72} strokeWidth={5} d="M240 222 C 240 262, 268 300, 320 312 S 410 318, 448 316" />
      </g>

      {/* Real photo: Dinesh & Raj with BNI award — the partnership made tangible */}
      <PhotoReveal
        p={p}
        from={0.5}
        to={0.7}
        href="/images/journey/new-name-biggift-stall.webp"
        x={100}
        y={110}
        width={280}
        height={160}
        rx={10}
        rotate={-2}
        dy={18}
      />

      <Appear p={p} from={0.82} to={0.96}>
        <Label x={300} y={344} size={12} weight={600} className="text-muted-foreground">together</Label>
      </Appear>

      <Sparkles area={[200, 200, 100, 80]} count={4} className="text-brand-600/30" />
    </>
  );
}

/** 12 · Gift box opens into Soulgreenie & Little Big — spring physics. */
export function Beyond({ p }: { p: P }) {
  const lidY = useTransform(p, [0.14, 0.36], [0, -46], { clamp: true });
  const lidR = useTransform(p, [0.14, 0.36], [0, -16], { clamp: true });
  return (
    <>
      {/* the box */}
      <Appear p={p} from={0} to={0.1}>
        <rect x="196" y="214" width="88" height="76" rx="4" className="fill-card" strokeWidth={2.2} />
        <path d="M240 214 V290" strokeWidth={4} className={ACCENT} />
      </Appear>

      {/* animated lid */}
      <m.g style={{ y: lidY, rotate: lidR }}>
        <Appear p={p} from={0} to={0.1}>
          <rect x="188" y="196" width="104" height="20" rx="4" className="fill-card" strokeWidth={2.2} />
          <path d="M240 196 V216" strokeWidth={4} className={ACCENT} />
          <path d="M240 196 C 224 176, 210 190, 232 196 M240 196 C 256 176, 270 190, 248 196" strokeWidth={3} className={ACCENT} />
        </Appear>
      </m.g>

      {/* burst rays */}
      <g strokeWidth={1.6} className="text-yellow-500">
        <Draw p={p} from={0.32} to={0.44} d="M240 190 V150 M214 196 L190 160 M266 196 L290 160" />
      </g>

      <Sparkles area={[200, 140, 80, 60]} count={5} className="text-yellow-400/40" />

      {/* Soulgreenie */}
      <Appear p={p} from={0.44} to={0.68} dx={50} dy={0}>
        <g className="text-green-700 dark:text-green-500">
          <path d="M66 176 C 66 130, 110 112, 140 112 C 140 150, 116 176, 66 176 Z" className="fill-green-600/20" stroke="currentColor" />
          <path d="M66 176 C 90 152, 110 136, 136 116" stroke="currentColor" strokeWidth={1.4} />
          <path d="M150 196 C 168 176, 190 180, 190 196 C 176 210, 160 210, 150 196 Z" className="fill-green-600/20" stroke="currentColor" />
          <circle cx="104" cy="230" r="30" className="fill-amber-700/20" stroke="#92400e" />
          {[[94, 222], [112, 226], [100, 240], [116, 242], [104, 212]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="#92400e" stroke="none" />
          ))}
          <image href="/images/brands/soulgreenie-light.svg" x={38} y={268} width={124} height={82} className="dark:hidden" />
          <image href="/images/brands/soulgreenie-dark.svg" x={38} y={268} width={124} height={82} className="hidden dark:block" />
        </g>
      </Appear>

      {/* Little Big */}
      <Appear p={p} from={0.56} to={0.8} dx={-50} dy={0}>
        <rect x="310" y="128" width="150" height="130" rx="10" fill="#1c1c20" stroke="#C9A227" strokeWidth={1.6} />
        <rect x="326" y="148" width="50" height="70" rx="4" fill="#2a2a30" stroke="#C9A227" strokeWidth={1.2} />
        <path d="M334 160 H368 M334 170 H360" stroke="#C9A227" strokeWidth={1} />
        <rect x="390" y="142" width="22" height="86" rx="9" fill="#2a2a30" stroke="#C9A227" strokeWidth={1.2} />
        <rect x="422" y="170" width="24" height="18" rx="3" fill="#C9A227" stroke="none" />
        <path d="M326 236 H446" stroke="#C9A227" strokeWidth={1} />
        <rect x="320" y="264" width="130" height="80" rx="8" fill="#1c1c20" stroke="none" />
        <image href="/images/brands/littlebig.svg" x={331} y={268.5} width={108} height={71} />
      </Appear>
    </>
  );
}

/** 13 · Network map — enhanced with pulsing connections and ripple from Bangalore. */
export function Reach({ p }: { p: P }) {
  const nodes: Array<[number, number]> = [
    [120, 84], [330, 70], [430, 150], [410, 290], [86, 280], [56, 170], [260, 320],
  ];
  const ring = useTransform(p, [0, 0.25], [0.4, 1], { clamp: true });
  return (
    <>
      {/* ripple rings from centre */}
      <m.g style={{ scale: ring }}>
        <circle cx="240" cy="190" r="70" strokeWidth={1} className="text-foreground/15" />
        <circle cx="240" cy="190" r="120" strokeWidth={1} className="text-foreground/10" />
      </m.g>

      {/* animated pulse ring */}
      <Appear p={p} from={0.1} to={0.2} dy={0}>
        <circle cx="240" cy="190" r="40" stroke="currentColor" strokeWidth={1} className="text-brand-600/30" fill="none">
          <animate attributeName="r" values="40;120;40" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.4;0;0.4" dur="4s" repeatCount="indefinite" />
        </circle>
      </Appear>

      {/* connections to partner nodes */}
      {nodes.map(([x, y], i) => {
        const a = 0.22 + i * 0.08;
        return (
          <g key={i}>
            <g className="text-brand-600/70">
              <Draw p={p} from={a} to={a + 0.12} strokeWidth={1.6} d={`M240 190 Q ${(240 + x) / 2 + (y - 190) * 0.2} ${(190 + y) / 2 - (x - 240) * 0.2}, ${x} ${y}`} />
            </g>
            <Appear p={p} from={a + 0.1} to={a + 0.14} dy={0} scale={0.3}>
              <circle cx={x} cy={y} r="6" className="fill-card" strokeWidth={2} />
              {/* pulse at each node */}
              <circle cx={x} cy={y} r="6" className="text-brand-600/20" fill="currentColor" stroke="none">
                <animate attributeName="r" values="6;14;6" dur={`${2 + i * 0.3}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.3;0;0.3" dur={`${2 + i * 0.3}s`} repeatCount="indefinite" />
              </circle>
            </Appear>
          </g>
        );
      })}

      {/* Bangalore centre */}
      <Appear p={p} from={0} to={0.1} scale={0.4} dy={0} className={ACCENT}>
        <circle cx="240" cy="190" r="10" className="fill-current" stroke="none" />
      </Appear>
      <Appear p={p} from={0.06} to={0.16}>
        <Label x={240} y={222} anchor="middle" size={14} weight={600}>Bangalore</Label>
      </Appear>

      {/* legend */}
      <Appear p={p} from={0.84} to={0.96}>
        <g transform="translate(24 340)">
          <circle cx="6" cy="-4" r="5" className="fill-brand-600" stroke="none" />
          <Label x={16} y={0} size={11} className="text-muted-foreground">Home</Label>
          <circle cx="66" cy="-4" r="5" className="fill-card" strokeWidth={1.6} />
          <Label x={76} y={0} size={11} className="text-muted-foreground">Partners</Label>
        </g>
      </Appear>
    </>
  );
}

/** 14 · Sunrise + real photo of Raj with Dr. Kiran Mazumdar-Shaw & Dev. */
export function Sunrise({ p }: { p: P }) {
  const sunY = useTransform(p, [0.04, 0.5], [70, 0], { clamp: true });
  const giftX = useTransform(p, [0.5, 0.78], [0, 150], { clamp: true });
  return (
    <>
      <defs>
        <clipPath id="jr-sky2">
          <rect width="480" height="250" />
        </clipPath>
        <linearGradient id="jr-dawn2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FDE68A" stopOpacity="0" />
          <stop offset="1" stopColor="#FB923C" stopOpacity="0.28" />
        </linearGradient>
      </defs>

      {/* dawn gradient */}
      <Appear p={p} from={0.1} to={0.5} dy={0}>
        <rect width="480" height="250" fill="url(#jr-dawn2)" stroke="none" />
      </Appear>

      {/* sun rise */}
      <g clipPath="url(#jr-sky2)">
        <m.g style={{ y: sunY }}>
          <circle cx="240" cy="250" r="52" fill="#F59E0B" stroke="none" />
          <g stroke="#F59E0B" strokeWidth={2.5}>
            <Draw p={p} from={0.36} to={0.56} d="M240 180 V150 M190 200 L168 178 M290 200 L312 178 M166 240 H136 M314 240 H344" />
          </g>
        </m.g>
      </g>
      <Draw p={p} from={0} to={0.14} strokeWidth={2} d="M20 250 H460" />

      {/* two hands */}
      <Appear p={p} from={0.42} to={0.52} dx={-20} dy={0}>
        <path d="M40 310 C 80 300, 120 296, 140 300 C 160 304, 166 316, 150 318 C 130 320, 104 316, 80 322" className="fill-card" />
      </Appear>
      <Appear p={p} from={0.44} to={0.54} dx={20} dy={0}>
        <path d="M440 310 C 400 300, 360 296, 340 300 C 320 304, 314 316, 330 318 C 350 320, 376 316, 400 322" className="fill-card" />
      </Appear>

      {/* gift passing */}
      <m.g style={{ x: giftX }}>
        <Appear p={p} from={0.46} to={0.54}>
          <rect x="146" y="266" width="38" height="32" rx="3" className="fill-brand-600/20 text-brand-600" stroke="currentColor" strokeWidth={2.2} />
          <path d="M165 266 V298" strokeWidth={3} className={ACCENT} />
          <path d="M165 266 C 156 256, 148 262, 160 266 M165 266 C 174 256, 182 262, 170 266" strokeWidth={2.2} className={ACCENT} />
        </Appear>
      </m.g>

      {/* Real photo: Raj with Dr. Kiran Mazumdar-Shaw & daughter Dev */}
      <PhotoReveal
        p={p}
        from={0.62}
        to={0.82}
        href="/images/journey/sunrise-raj-kiran.webp"
        x={20}
        y={40}
        width={200}
        height={130}
        rx={10}
        rotate={-3}
        dy={16}
      />

      {/* the journey ribbon */}
      <g className={ACCENT}>
        <Draw
          p={p}
          from={0.7}
          to={1}
          strokeWidth={3}
          d="M20 344 C 140 344, 190 344, 226 330 C 262 316, 250 290, 236 300 C 222 310, 242 336, 280 338 C 340 342, 400 344, 460 344"
        />
      </g>

      <Sparkles area={[180, 100, 120, 100]} count={5} className="text-amber-400/30" />
    </>
  );
}
