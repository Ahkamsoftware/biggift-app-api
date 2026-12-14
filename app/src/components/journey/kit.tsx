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

/**
 * Frame for a scene illustration. The SVG is decorative to assistive tech;
 * the frame carries a plain-language description instead, and a visible
 * "Illustration" tag keeps it clear that these are not archive photos.
 */
export function VisualFrame({
  label,
  className,
  children,
  viewBox = "0 0 480 360",
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
  viewBox?: string;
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
        Illustration
      </span>
    </div>
  );
}
