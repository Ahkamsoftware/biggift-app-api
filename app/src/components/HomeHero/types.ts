/** Shapes of the hero document. The API validates them: api/app/hero/schemas.py. */
import defaults from "./defaults.json";

export type HeroContent = (typeof defaults)["versions"];
export type VersionId = keyof HeroContent;
export type HeroMode = "single" | "rotate" | "seasonal";

export interface Slide {
  id: string;
  layout: "composed" | "artwork";
  tag: string;
  title: string;
  text: string;
  ctaLabel: string;
  link: string;
  from: string;
  via: string;
  accent: string;
  photos: { image: string }[];
  desktopImage: string;
  mobileImage: string;
  alt: string;
}

export interface Season {
  key: string;
  name: string;
  enabled: boolean;
  allYear: boolean;
  start: string | null;
  end: string | null;
  slides: Slide[];
}

export interface HeroDocument {
  mode: HeroMode;
  single: { version: VersionId };
  rotate: { order: VersionId[]; strategy: "per_visit" | "interval"; every: number; unit: "hours" | "days" };
  seasonal: { slideSeconds: number; seasons: Season[] };
  versions: HeroContent;
}

/** What GET /public/hero returns. */
export type PublicHero =
  | { mode: "seasonal"; slideSeconds: number; slides: Slide[] }
  | { mode: "single" | "rotate"; strategy: "per_visit" | "interval" | null; versions: VersionId[]; content: Partial<HeroContent> };

export const DEFAULTS = defaults as unknown as HeroDocument;
