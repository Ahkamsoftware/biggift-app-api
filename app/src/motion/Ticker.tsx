import React, { useLayoutEffect, useRef, useState } from "react";
import { m, useAnimationFrame, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface TickerProps {
  /** One copy of the items; the ticker repeats them for a seamless loop. */
  children: React.ReactNode;
  /** Pixels per second. */
  speed?: number;
  direction?: "left" | "right";
  /** Speed multiplier while hovered (the strip slows instead of stopping). */
  hoverFactor?: number;
  /** Width of the faded edges (px). */
  fadeWidth?: number;
  className?: string;
  trackClassName?: string;
  "aria-label"?: string;
}

/**
 * Endless marquee: moves at a constant px/s, eases down to `hoverFactor` on
 * hover, idles while off-screen, and stays still for reduced-motion users.
 */
export function Ticker({
  children,
  speed = 100,
  direction = "left",
  hoverFactor = 0.2,
  fadeWidth = 50,
  className,
  trackClassName,
  ...rest
}: TickerProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const x = useMotionValue(0);
  const factor = useRef(1);
  const target = useRef(1);
  const visible = useInView(viewport, { margin: "100px" });
  const reduce = useReducedMotion();
  // enough copies to cover the widest screen plus one, so no gap ever shows
  const [copies, setCopies] = useState(2);

  useLayoutEffect(() => {
    const measure = () => {
      if (!viewport.current || !track.current) return;
      const copyWidth = track.current.scrollWidth / copies;
      if (!copyWidth) return;
      const need = Math.max(2, Math.ceil(viewport.current.clientWidth / copyWidth) + 1);
      if (need !== copies) setCopies(need);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [copies]);

  useAnimationFrame((_, delta) => {
    if (!visible || reduce || !track.current) return;
    const half = track.current.scrollWidth / copies; // width of one copy
    if (!half) return;
    // ease the speed toward its target so hover feels like a brake, not a stop
    factor.current += (target.current - factor.current) * Math.min(1, delta / 200);
    const step = (speed * factor.current * delta) / 1000;
    let next = x.get() + (direction === "left" ? -step : step);
    if (next <= -half) next += half;
    if (next > 0) next -= half;
    x.set(next);
  });

  const mask = `linear-gradient(to right, transparent, #000 ${fadeWidth}px, #000 calc(100% - ${fadeWidth}px), transparent)`;

  return (
    <div
      ref={viewport}
      className={cn("overflow-hidden w-full", className)}
      style={{ WebkitMaskImage: mask, maskImage: mask }}
      onPointerEnter={() => (target.current = hoverFactor)}
      onPointerLeave={() => (target.current = 1)}
      {...rest}
    >
      <m.ul ref={track} className={cn("flex w-max", trackClassName)} style={{ x }}>
        {children}
        {/* repeated copies: decorative, hidden from assistive tech */}
        {Array.from({ length: copies - 1 }, (_, n) =>
          React.Children.toArray(children).map((child, i) =>
            React.isValidElement<React.HTMLAttributes<HTMLElement>>(child)
              ? React.cloneElement(child, { key: `copy-${n}-${i}`, "aria-hidden": true, ...{ "data-copy": "" } })
              : child
          )
        )}
      </m.ul>
    </div>
  );
}

export default Ticker;
