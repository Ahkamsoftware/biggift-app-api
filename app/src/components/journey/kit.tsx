import React from "react";
import { m, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { useSeg } from "./util";

/**
 * Drawing kit for the journey illustrations. Every scene is an SVG whose parts
 * are tied to a 0→1 scroll progress value, so the drawing builds as the
 * visitor scrolls and rewinds when they scroll back. Motion values update the
 * DOM directly: no React re-render per scroll tick.
 */

export type P = MotionValue<number>;

type PathProps = Omit<React.ComponentProps<typeof m.path>, "style">;

/** A stroke that draws itself between `from` and `to`. */
export function Draw({ p, from, to, ...rest }: { p: P; from: number; to: number } & PathProps) {
  const s = useSeg(p, from, to);
  // hide the round-cap dot a zero-length path would still paint
  const opacity = useTransform(s, (v) => (v > 0.001 ? 1 : 0));
  return <m.path style={{ pathLength: s, opacity }} {...rest} />;
}

/** A group that fades and rises into place. `out` fades it away again later. */
export function Appear({
  p,
  from,
  to,
  out,
  dy = 10,
  dx = 0,
  scale,
  className,
  children,
}: {
  p: P;
  from: number;
  to: number;
  /** [start, end] of a fade-out. */
  out?: [number, number];
  dy?: number;
  dx?: number;
  /** Starting scale (e.g. 1.6 for a stamp landing). */
  scale?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const input = out ? [from, to, out[0], out[1]] : [from, to];
  const opacity = useTransform(p, input, out ? [0, 1, 1, 0] : [0, 1], { clamp: true });
  const s = useSeg(p, from, to);
  const y = useTransform(s, [0, 1], [dy, 0]);
  const x = useTransform(s, [0, 1], [dx, 0]);
  const sc = useTransform(s, [0, 1], [scale ?? 1, 1]);
  return (
    <m.g className={className} style={{ opacity, y, x, scale: sc }}>
      {children}
    </m.g>
  );
}

/** Small text label (SVG). */
export function Label({
  x,
  y,
  children,
  size = 13,
  anchor = "start",
  weight = 500,
  className,
}: {
  x: number;
  y: number;
  children: React.ReactNode;
  size?: number;
  anchor?: "start" | "middle" | "end";
  weight?: number;
  className?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={weight}
      textAnchor={anchor}
      stroke="none"
      fill="currentColor"
      className={className}
      style={{ fontFamily: "Poppins, sans-serif" }}
    >
      {children}
    </text>
  );
}

/** A simple person silhouette (head + shoulders), centred on x, feet at y. */
export function Person({ x, y, s = 1, className }: { x: number; y: number; s?: number; className?: string }) {
  return (
    <g className={className} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-34} r={8} className="fill-card" />
      <path d="M-14 0 C -14 -16, -8 -22, 0 -22 C 8 -22, 14 -16, 14 0" className="fill-card" />
    </g>
  );
}

/** A real photo that fades/slides into the SVG scene as a collage element. */
export function PhotoReveal({
  p,
  from,
  to,
  out,
  href,
  x,
  y,
  width,
  height,
  rx = 8,
  rotate = 0,
  shadow = true,
  dy = 16,
  dx = 0,
  scale,
  className,
}: {
  p: P;
  from: number;
  to: number;
  out?: [number, number];
  href: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rx?: number;
  rotate?: number;
  shadow?: boolean;
  dy?: number;
  dx?: number;
  scale?: number;
  className?: string;
}) {
  const clipId = `jr-photo-${x}-${y}`;
  return (
    <Appear p={p} from={from} to={to} out={out} dy={dy} dx={dx} scale={scale} className={className}>
      <g transform={rotate ? `rotate(${rotate} ${x + width / 2} ${y + height / 2})` : undefined}>
        {shadow && (
          <rect x={x + 2} y={y + 3} width={width} height={height} rx={rx} fill="black" fillOpacity={0.15} stroke="none" />
        )}
        <rect x={x} y={y} width={width} height={height} rx={rx} className="fill-card" strokeWidth={3} />
        <defs>
          <clipPath id={clipId}>
            <rect x={x + 3} y={y + 3} width={width - 6} height={height - 6} rx={Math.max(rx - 2, 0)} />
          </clipPath>
        </defs>
        <image
          href={href}
          x={x + 3}
          y={y + 3}
          width={width - 6}
          height={height - 6}
          clipPath={`url(#${clipId})`}
          preserveAspectRatio="xMidYMid slice"
        />
      </g>
    </Appear>
  );
}

/** A group whose children shift vertically at a different scroll rate, creating depth. */
export function ParallaxLayer({
  p,
  rate = 0.5,
  children,
}: {
  p: P;
  rate?: number;
  children: React.ReactNode;
}) {
  const y = useTransform(p, [0, 1], [rate * 18, rate * -18]);
  return <m.g style={{ y }}>{children}</m.g>;
}

/** Lightweight floating sparkle particles via CSS animation. */
export function Sparkles({
  area,
  count = 6,
  className = "text-brand-600/40",
}: {
  area: [number, number, number, number];
  count?: number;
  className?: string;
}) {
  const [ax, ay, aw, ah] = area;
  const dots = React.useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        cx: ax + ((i * 137.5) % aw),
        cy: ay + (((i * 89.3) % ah)),
        r: 1.5 + (i % 3) * 0.8,
        delay: `${(i * 0.4).toFixed(1)}s`,
        dur: `${2.2 + (i % 4) * 0.6}s`,
      })),
    [ax, ay, aw, ah, count],
  );
  return (
    <g className={className}>
      {dots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill="currentColor" stroke="none" opacity={0}>
          <animate attributeName="opacity" values="0;0.7;0" dur={d.dur} begin={d.delay} repeatCount="indefinite" />
          <animate attributeName="cy" values={`${d.cy};${d.cy - 12};${d.cy}`} dur={d.dur} begin={d.delay} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

/** Glow pulse behind a key moment — animated radial gradient. */
export function GlowPulse({
  p,
  from,
  to,
  cx,
  cy,
  r = 60,
  className = "text-brand-600",
}: {
  p: P;
  from: number;
  to: number;
  cx: number;
  cy: number;
  r?: number;
  className?: string;
}) {
  const s = useSeg(p, from, to);
  const opacity = useTransform(s, [0, 0.5, 1], [0, 0.25, 0.12]);
  const scale = useTransform(s, [0, 0.5, 1], [0.5, 1, 1.2]);
  return (
    <m.circle
      cx={cx}
      cy={cy}
      r={r}
      fill="currentColor"
      stroke="none"
      className={className}
      style={{ opacity, scale }}
    />
  );
}

/**
 * Frame for a scene illustration. The SVG is decorative to assistive tech;
 * the frame carries a plain-language description instead.
 */
export function VisualFrame({
  label,
  className,
  children,
  viewBox = "0 0 480 360",
  mixed,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
  viewBox?: string;
  mixed?: boolean;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-border bg-card shadow-sm",
        className,
      )}
    >
      <svg
        viewBox={viewBox}
        className="h-full w-full text-foreground/75"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        focusable="false"
      >
        {children}
      </svg>
      <span
        aria-hidden
        className="absolute bottom-3 right-4 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70"
      >
        {mixed ? "Our story" : "Illustration"}
      </span>
    </div>
  );
}
