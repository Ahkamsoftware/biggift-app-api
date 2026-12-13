import React, { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * LiquidGlass — Apple-style (iOS 26 / macOS 26) "Liquid Glass" material.
 *
 * Layers (styles live in src/index.css under "Liquid Glass"):
 *  - translucent tint + backdrop blur/saturation (richer colours through the glass)
 *  - specular rim: layered inset shadows for the top-left / bottom-right bevels
 *  - optional tint overlay (::before) and pointer-tracking sheen (::after)
 *  - opt-in `refraction` (Chromium desktop only): a shared SVG turbulence displacement
 *    filter that bends the backdrop like liquid. Everyone else keeps plain backdrop-filter.
 *
 * Place it over colourful / scrolling content — over solid white it looks flat.
 */

export type LiquidGlassVariant = "regular" | "clear" | "prominent" | "liquid" | "menu";

type LiquidGlassProps<T extends React.ElementType = "div"> = {
  as?: T;
  variant?: LiquidGlassVariant;
  /** Pointer-tracking sheen on hover + spring scale on press. */
  interactive?: boolean;
  /** Tint overlay (rgb/rgba/hex). Text colour flips to #111 / #fff for contrast. */
  tintColor?: string;
  /** Corner radius; numbers are px. Use 9999 for a capsule. */
  borderRadius?: string | number;
  /**
   * Experimental SVG liquid refraction (Chromium desktop only; default off).
   * In testing, Chrome drops the whole backdrop-filter when url() is combined with
   * large blurs (16–24px) — fine with small blurs (~4–6px), e.g. variant="clear".
   */
  refraction?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "className" | "style" | "children">;

// Literal class names so Tailwind's content scan keeps them (they live in @layer components).
const VARIANT_CLASS: Record<LiquidGlassVariant, string> = {
  regular: "lg-glass--regular",
  clear: "lg-glass--clear",
  prominent: "lg-glass--prominent",
  liquid: "lg-glass--liquid",
  menu: "lg-glass--menu",
};

/* ---------- tint contrast ---------- */

function parseColor(input: string): [number, number, number, number] | null {
  const s = input.trim().toLowerCase();
  const hex = s.match(/^#([0-9a-f]{3,8})$/);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  const rgb = s.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const p = rgb[1].split(/[\s,/]+/).filter(Boolean);
    if (p.length < 3) return null;
    const a = p[3] === undefined ? 1 : p[3].endsWith("%") ? parseFloat(p[3]) / 100 : parseFloat(p[3]);
    return [parseFloat(p[0]), parseFloat(p[1]), parseFloat(p[2]), isNaN(a) ? 1 : a];
  }
  return null;
}

/** #111111 or #FFFFFF, whichever reads better on the tint composited over a light backdrop. */
function contrastText(tint: string): string | undefined {
  const c = parseColor(tint);
  if (!c) return undefined;
  const [r, g, b, a] = c;
  const lin = (v: number) => {
    const x = (a * v + (1 - a) * 255) / 255; // blend over white page
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  // contrast vs white = 1.05/(L+.05), vs #111 ≈ (L+.05)/0.0556
  return 1.05 / (L + 0.05) > (L + 0.05) / 0.0556 ? "#FFFFFF" : "#111111";
}

/* ---------- refraction (Chromium) ---------- */

let refractionSupport: boolean | null = null;
function supportsBackdropRefraction(): boolean {
  if (refractionSupport !== null) return refractionSupport;
  if (typeof window === "undefined") return (refractionSupport = false);
  // SVG url() inside backdrop-filter only renders in Chromium. userAgentData is Chromium-only.
  const brands: { brand: string }[] | undefined = (navigator as any).userAgentData?.brands;
  const isChromium = !!brands?.some((b) => /Chromium/i.test(b.brand));
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches; // skip on mobile GPUs
  const reduced = window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
  refractionSupport = isChromium && finePointer && !reduced;
  // Inject the filter *before* any element references it: Chrome resolves the
  // backdrop-filter url() once and won't pick up a filter added afterwards.
  if (refractionSupport) ensureRefractionFilter();
  return refractionSupport;
}

const FILTER_ID = "liquid-glass-refraction";

/**
 * One shared SVG filter, injected once at <body> level. (Chrome only resolves
 * backdrop-filter url() reliably for filters outside the element, and an feImage-based
 * map didn't render in-app, so the displacement comes from low-frequency turbulence:
 * a gentle liquid bend that the following blur softens.)
 */
function ensureRefractionFilter() {
  if (typeof document === "undefined" || document.getElementById(FILTER_ID)) return;
  const holder = document.createElement("div");
  holder.innerHTML =
    `<svg aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none">` +
    `<filter id="${FILTER_ID}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="noise"/>` +
    `<feGaussianBlur in="noise" stdDeviation="2" result="softNoise"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="softNoise" scale="20" xChannelSelector="R" yChannelSelector="G"/>` +
    `</filter></svg>`;
  document.body.appendChild(holder.firstChild as Node);
}

/* ---------- component ---------- */

export function LiquidGlass<T extends React.ElementType = "div">({
  as,
  variant = "regular",
  interactive = false,
  tintColor,
  borderRadius = "24px",
  refraction = false,
  className,
  style,
  children,
  ...rest
}: LiquidGlassProps<T>) {
  const Tag = (as || "div") as React.ElementType;
  const ref = useRef<HTMLElement>(null);
  const useRefraction = refraction && supportsBackdropRefraction();

  // Pointer sheen: write CSS vars directly (no re-render per mousemove).
  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--lg-x", `${e.clientX - r.left}px`);
    el.style.setProperty("--lg-y", `${e.clientY - r.top}px`);
  }, []);

  // Spring press: 0.97 while held → 1.02 → 1 on release.
  const press = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove("lg-release");
    el.classList.add("lg-pressed");
  }, []);
  const release = useCallback(() => {
    const el = ref.current;
    if (!el || !el.classList.contains("lg-pressed")) return;
    el.classList.remove("lg-pressed");
    void el.offsetWidth; // restart the animation
    el.classList.add("lg-release");
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!interactive || !el) return;
    const done = () => el.classList.remove("lg-release");
    el.addEventListener("animationend", done);
    return () => el.removeEventListener("animationend", done);
  }, [interactive]);

  const radius = typeof borderRadius === "number" ? `${borderRadius}px` : borderRadius;
  const fg = tintColor ? contrastText(tintColor) : undefined;

  const p = rest as any;
  return (
    <Tag
      ref={ref}
      {...rest}
      data-refract={useRefraction ? "" : undefined}
      className={cn(
        "lg-glass",
        VARIANT_CLASS[variant],
        interactive && "lg-interactive",
        tintColor && "lg-tinted",
        fg === "#FFFFFF" && "lg-on-dark",
        className
      )}
      style={{
        borderRadius: radius,
        ...(tintColor ? { ["--lg-tint" as string]: tintColor } : null),
        ...(fg ? { color: fg } : null),
        ...style,
      }}
      onPointerMove={interactive ? (e: React.PointerEvent) => { onPointerMove(e); p.onPointerMove?.(e); } : p.onPointerMove}
      onPointerDown={interactive ? (e: React.PointerEvent) => { press(); p.onPointerDown?.(e); } : p.onPointerDown}
      onPointerUp={interactive ? (e: React.PointerEvent) => { release(); p.onPointerUp?.(e); } : p.onPointerUp}
      onPointerLeave={interactive ? (e: React.PointerEvent) => { release(); p.onPointerLeave?.(e); } : p.onPointerLeave}
      onPointerCancel={interactive ? (e: React.PointerEvent) => { release(); p.onPointerCancel?.(e); } : p.onPointerCancel}
    >
      {children}
    </Tag>
  );
}

export default LiquidGlass;
