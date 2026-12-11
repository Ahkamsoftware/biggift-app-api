/**
 * Dark theme for the login screens and the admin portals, without touching every component.
 *
 * The portals are styled with literal Tailwind colours (bg-white, text-gray-900,
 * border-gray-200, bg-blue-50 …). This plugin emits, for each of those classes that is
 * actually used, a second rule that only applies under `.dark`:
 *
 *   .bg-white            { background-color: #fff }          ← Tailwind core (unchanged)
 *   :where(html.dark) .bg-white { background-color: <dark surface> } ← this plugin
 *
 * Variants come for free (hover:bg-gray-50 gets its own dark hover rule) and common opacity
 * modifiers are covered (bg-white/80 → 80% of the dark surface). Light mode output is unchanged, and an explicit
 * `dark:` class written in a component still wins because Tailwind emits variants last.
 *
 * `.dark` is only ever set on the themed routes (see src/theme/ThemeProvider.tsx), so the
 * storefront is never affected.
 */
import plugin from "tailwindcss/plugin";
import colors from "tailwindcss/colors";

type Rgb = [number, number, number];

const hexToRgb = (hex: string): Rgb => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = (hex: string, alpha = 1) => {
  const [r, g, b] = hexToRgb(hex);
  return alpha >= 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${alpha})`;
};

/* ── Neutral dark palette (charcoal, very slightly cool so brand red stays warm) ── */
export const DARK = {
  page: "#0e0e11", // bg-gray-50 / --background: behind the cards
  surface: "#17171b", // bg-white / --card: cards, header, sidebar, tables
  raised: "#202026", // bg-gray-100: chips, table heads, hovers
  raised2: "#2a2a31", // bg-gray-200
  raised3: "#36363e", // bg-gray-300
  line1: "#222228", // border-gray-100
  line2: "#2c2c33", // border-gray-200 / --border
  line3: "#3a3a43", // border-gray-300
  line4: "#52525c", // border-gray-400
  text900: "#f4f4f5",
  text800: "#e7e7ea",
  text700: "#d1d1d6",
  text600: "#b4b4bc",
  text500: "#a0a0a9",
  text400: "#8e8e98",
  text300: "#6b6b75",
};

type Prop = "bg" | "text" | "border" | "ring" | "placeholder" | "fill" | "stroke" | "gradient";

/** Neutral greys: inverted so text stays readable and surfaces stay dark. */
const GRAY: Record<string, Partial<Record<Prop, string>>> = {
  white: { bg: DARK.surface, border: DARK.line2, gradient: DARK.surface },
  "gray-50": { bg: DARK.page, border: DARK.line1, text: DARK.text900, gradient: DARK.page },
  "gray-100": { bg: DARK.raised, border: DARK.line1, text: DARK.text800, gradient: DARK.raised },
  "gray-200": { bg: DARK.raised2, border: DARK.line2, text: DARK.text700, ring: DARK.line3, gradient: DARK.raised2 },
  // text-gray-300 is only used on dark blocks (footer) or as faint spinners: leave it as is.
  "gray-300": { bg: DARK.raised3, border: DARK.line3, ring: DARK.line3 },
  "gray-400": { border: DARK.line4, text: DARK.text400, placeholder: DARK.text300, ring: DARK.line4 },
  "gray-500": { text: DARK.text500, placeholder: DARK.text400 },
  "gray-600": { text: DARK.text600 },
  // Dark-by-design fills (dark buttons, badges, footer chips) stay dark but lift off the
  // charcoal surface so they remain visible; white text on them stays > 12:1.
  "gray-700": { bg: "#34343c", text: DARK.text700, border: DARK.line4 },
  "gray-800": { bg: "#2a2a31", text: DARK.text800 },
  "gray-900": { bg: "#303038", text: DARK.text900, border: DARK.line3 },
  "gray-950": { text: DARK.text900 },
  black: { text: DARK.text900 },
  // light blue-grey panels from the design system
  surface: { bg: DARK.raised },
  "surface-light": { bg: DARK.page },
};
// Same treatment for the other neutral scales, in case a component uses them.
for (const scale of ["slate", "zinc", "neutral", "stone"]) {
  for (const shade of ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"]) {
    GRAY[`${scale}-${shade}`] = GRAY[`gray-${shade}`];
  }
}

/** Brand red: tints become translucent red, text is lifted so it passes contrast on charcoal. */
const BRAND_TEXT_600 = "#f2675f";
const BRAND_TEXT_700 = "#f79a94";
const BRAND_BASE = "#DA251C";

/**
 * Chromatic families: light tints (50–200) become translucent washes of the colour,
 * dark text (600–950) becomes the light end of the scale. Solid 400–600 fills are kept.
 */
const CHROMA: Record<string, { base: string; t300: string; t400: string; t200: string }> = {};
const add = (name: string, src: Record<string, string>) => {
  CHROMA[name] = { base: src["500"], t200: src["200"], t300: src["300"], t400: src["400"] };
};
for (const name of [
  "red", "orange", "amber", "yellow", "lime", "green", "emerald", "teal", "cyan",
  "sky", "blue", "indigo", "violet", "purple", "fuchsia", "pink", "rose",
] as const) {
  add(name, colors[name] as unknown as Record<string, string>);
}
// Semantic aliases in tailwind.config.ts
CHROMA.success = CHROMA.green;
CHROMA.warning = CHROMA.yellow;
CHROMA.info = CHROMA.blue;

function chromaFor(name: string, shade: number, prop: Prop): string | undefined {
  if (name === "brand") {
    if (prop === "bg" || prop === "gradient") {
      // brand-50 is a whisper of pink in light mode (filter bars, active rows): keep it subtle
      if (shade === 50) return rgba(BRAND_BASE, 0.07);
      if (shade === 100) return rgba(BRAND_BASE, 0.15);
      return undefined; // brand-600/700 fills stay as they are
    }
    if (prop === "border" || prop === "ring") return shade <= 100 ? rgba(BRAND_BASE, 0.35) : undefined;
    if (prop === "text") return shade === 600 ? BRAND_TEXT_600 : shade >= 700 ? BRAND_TEXT_700 : undefined;
    return undefined;
  }
  const c = CHROMA[name];
  if (!c) return undefined;
  switch (prop) {
    case "bg":
    case "gradient":
      if (shade === 50) return rgba(c.base, 0.1);
      if (shade === 100) return rgba(c.base, 0.16);
      if (shade === 200) return rgba(c.base, 0.24);
      if (shade >= 800) return rgba(c.base, 0.3); // dark chips: keep a tinted, not black, fill
      return undefined;
    case "border":
    case "ring":
      if (shade <= 100) return rgba(c.base, 0.25);
      if (shade === 200) return rgba(c.base, 0.35);
      if (shade === 300) return rgba(c.base, 0.5);
      return undefined;
    case "text":
      if (shade === 600) return c.t400;
      if (shade === 700) return c.t300;
      if (shade >= 800) return c.t200;
      return undefined;
    case "placeholder":
      return undefined;
    default:
      return undefined;
  }
}

/** Dark replacement for `<prop>-<colour>`, or undefined to leave the class alone. */
function darkColor(prop: Prop, key: string): string | undefined {
  if (GRAY[key]) return GRAY[key][prop];
  const m = /^([a-z]+)-(\d{2,3})$/.exec(key);
  if (!m) return undefined;
  return chromaFor(m[1], Number(m[2]), prop);
}

/** All colour keys we know how to map, e.g. "white", "gray-200", "blue-50", "brand-600". */
const KEYS: string[] = [
  ...Object.keys(GRAY),
  ...["brand", ...Object.keys(CHROMA)].flatMap((n) =>
    ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"].map((s) => `${n}-${s}`),
  ),
];

/** Applies an opacity modifier (bg-white/80) on top of the mapped colour. */
function withModifier(color: string, modifier: string | null | undefined): string {
  if (!modifier) return color;
  const pct = Number(modifier);
  if (Number.isNaN(pct)) return color;
  const m = /^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/.exec(color);
  if (m) {
    const a = (m[4] ? Number(m[4]) : 1) * (pct / 100);
    return `rgb(${m[1]} ${m[2]} ${m[3]} / ${Math.round(a * 1000) / 1000})`;
  }
  return rgba(color, pct / 100);
}

const toRgb = (c: string) => (c.startsWith("#") ? rgba(c) : c);

/**
 * The dark-mode ancestor, written as an attribute selector inside :where():
 * - not a `.dark` class selector, so Tailwind doesn't index all ~23k rules under the word
 *   "dark" (which appears in the source) and emit them all — only classes actually used ship;
 * - zero specificity, so `.dark .bg-white` ties `.bg-white` and wins by coming later, while an
 *   explicit `dark:bg-…` written in a component (higher specificity) still wins over this map.
 */
const DARK_SCOPE = ':where(html[class~="dark"])';

/** Opacity modifiers we emit dark rules for (bg-white/80, border-gray-200/60 …). */
const OPACITIES = ["5", "10", "15", "20", "25", "30", "40", "50", "60", "70", "75", "80", "90", "95"];

type Decl = Record<string, string>;
/** How each utility prefix turns a dark colour into declarations (+ optional sub-selector). */
const PREFIXES: { prefix: string; prop: Prop; decl: (c: string) => Decl; sub?: string; opacity?: boolean }[] = [
  { prefix: "bg", prop: "bg", decl: (c) => ({ "background-color": c }), opacity: true },
  { prefix: "text", prop: "text", decl: (c) => ({ color: c }), opacity: true },
  { prefix: "border", prop: "border", decl: (c) => ({ "border-color": c }), opacity: true },
  { prefix: "border-t", prop: "border", decl: (c) => ({ "border-top-color": c }), opacity: true },
  { prefix: "border-b", prop: "border", decl: (c) => ({ "border-bottom-color": c }), opacity: true },
  { prefix: "border-l", prop: "border", decl: (c) => ({ "border-left-color": c }), opacity: true },
  { prefix: "border-r", prop: "border", decl: (c) => ({ "border-right-color": c }), opacity: true },
  { prefix: "border-x", prop: "border", decl: (c) => ({ "border-inline-color": c }) },
  { prefix: "border-y", prop: "border", decl: (c) => ({ "border-block-color": c }) },
  { prefix: "divide", prop: "border", decl: (c) => ({ "border-color": c }), sub: " > :not([hidden]) ~ :not([hidden])", opacity: true },
  { prefix: "ring", prop: "ring", decl: (c) => ({ "--tw-ring-color": c }), opacity: true },
  { prefix: "ring-offset", prop: "bg", decl: (c) => ({ "--tw-ring-offset-color": c }) },
  { prefix: "placeholder", prop: "placeholder", decl: (c) => ({ color: c }), sub: "::placeholder", opacity: true },
  {
    prefix: "from",
    prop: "gradient",
    decl: (c) => ({
      "--tw-gradient-from": `${c} var(--tw-gradient-from-position)`,
      "--tw-gradient-to": `${withModifier(c, "0")} var(--tw-gradient-to-position)`,
      "--tw-gradient-stops": "var(--tw-gradient-from), var(--tw-gradient-to)",
    }),
    opacity: true,
  },
  {
    prefix: "via",
    prop: "gradient",
    decl: (c) => ({
      "--tw-gradient-to": `${withModifier(c, "0")} var(--tw-gradient-to-position)`,
      "--tw-gradient-stops": `var(--tw-gradient-from), ${c} var(--tw-gradient-via-position), var(--tw-gradient-to)`,
    }),
    opacity: true,
  },
  { prefix: "to", prop: "gradient", decl: (c) => ({ "--tw-gradient-to": `${c} var(--tw-gradient-to-position)` }), opacity: true },
];

/**
 * Every rule is registered under its exact class name (`.bg-white`, `.bg-white\/80` …) rather than
 * as a `bg-*` pattern. A pattern would compete with Tailwind's own `bg-*` for arbitrary values
 * (`bg-[#25D366]`), and Tailwind drops classes that two utilities claim. Exact names never
 * collide, and Tailwind still only emits the ones that appear in the source.
 */
export function buildDarkUtilities(): Record<string, Record<string, Decl>> {
  const out: Record<string, Record<string, Decl>> = {};
  for (const { prefix, prop, decl, sub = "", opacity } of PREFIXES) {
    for (const key of KEYS) {
      const dark = darkColor(prop, key);
      if (!dark) continue;
      const color = toRgb(dark);
      out[`.${prefix}-${key}`] = { [`${DARK_SCOPE} &${sub}`]: decl(color) };
      if (!opacity) continue;
      for (const o of OPACITIES) {
        // bg-white/10…/60 is a translucent highlight over a coloured block (frosted chips on red
        // banners): keep it white. Near-opaque bg-white/70+ is a panel, so it goes dark.
        if (prefix === "bg" && key === "white" && Number(o) < 70) continue;
        out[`.${prefix}-${key}\\/${o}`] = { [`${DARK_SCOPE} &${sub}`]: decl(withModifier(color, o)) };
      }
    }
  }
  return out;
}

export default plugin(({ addUtilities }) => {
  addUtilities(buildDarkUtilities());
});
