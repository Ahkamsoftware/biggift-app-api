/**
 * What lets the admin mockup edit a hero. For customers every helper here is a
 * pass-through; inside HeroEditContext they mark text and images as editable.
 */
import React, { createContext, useContext } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "motion/react";

export interface HeroEdit {
  editing: boolean;
  /** Path of the field being edited, so hidden items (step 3, slide 4) can be shown. */
  focus: string | null;
}

export const HeroEditContext = createContext<HeroEdit>({ editing: false, focus: null });

export const useHeroEdit = () => useContext(HeroEditContext);

/** Animations and auto-advance are off for reduced motion and while editing. */
export function useHeroStill() {
  const reduce = useReducedMotion();
  return useHeroEdit().editing || !!reduce;
}

/** The index after `prefix.` in the focused path, e.g. focus "stops.2.title" → 2. */
export function useFocusIndex(prefix: string): number | null {
  const { focus } = useHeroEdit();
  if (!focus?.startsWith(`${prefix}.`)) return null;
  const index = Number(focus.slice(prefix.length + 1).split(".")[0]);
  return Number.isInteger(index) ? index : null;
}

/** A piece of editable text. `p` is its path in the content. */
export function E({ p, v }: { p: string; v: string }) {
  const { editing } = useHeroEdit();
  if (!editing) return <>{v}</>;
  return (
    <span data-hero-text={p} className={v ? undefined : "opacity-60"}>
      {v || "+ add text"}
    </span>
  );
}

/**
 * Props for an editable <img>: the chosen picture, the built-in one if it is
 * missing or broken, and the marker the mockup looks for.
 */
export function useHeroImage() {
  const { editing } = useHeroEdit();
  return (p: string, src: string | undefined, fallback: string) => ({
    src: src || fallback,
    onError: (e: React.SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      if (img.getAttribute("src") !== fallback) img.src = fallback;
    },
    "data-hero-image": editing ? p : undefined,
  });
}

/** A CSS background with a built-in picture underneath, for broken links. */
export const heroBackground = (src: string, fallback: string) => `url("${src || fallback}"), url("${fallback}")`;

/** A site path uses the router; a full address is a normal link. */
export const HeroLink = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(
  ({ to, children, ...rest }, ref) =>
    /^https?:/i.test(to) ? (
      <a ref={ref} href={to} {...rest}>{children}</a>
    ) : (
      <Link ref={ref} to={to || "/"} {...rest}>{children}</Link>
    ),
);
HeroLink.displayName = "HeroLink";
