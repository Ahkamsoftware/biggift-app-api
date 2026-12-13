import type { Transition } from "motion/react";

/**
 * Motion presets. Values match the reference site the client chose
 * (companystore.io, a Framer site), read from its published animation config.
 */

/** Section / hero entrance: firm spring with no visible overshoot. */
export const springReveal: Transition = { type: "spring", stiffness: 400, damping: 80, mass: 1 };

/** Per-letter text flip. */
export const springText: Transition = { type: "spring", duration: 1, bounce: 0 };

/** Hover / press on buttons and cards. */
export const springHover: Transition = { type: "spring", duration: 0.4, bounce: 0.2 };

/** Storefront: how far content travels up as it appears (px). */
export const revealOffset = 100;
/** Delay before a section animates once it is in view (s). */
export const revealDelay = 0.1;
/** Delay before the hero animates on page load (s). */
export const heroDelay = 0.3;
/** A section reveals once its top edge is 25% up from the bottom of the screen. */
export const revealMargin = "0px 0px -25% 0px";
/** Gap between letters in a text flip (s). */
export const letterStagger = 0.05;
/** 3D depth used by reveals and flips. */
export const perspective = 1200;

/** Portals (admin, client admin, employee): calmer, shorter movement. */
export const portal = {
  offset: 12,
  transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } as Transition,
  stagger: 0.045,
  hoverScale: 1.005,
};

/** Route change: old page fades out quickly, the new page builds itself in. */
export const pageFade: Transition = { duration: 0.15, ease: "easeOut" };

/** Spread on an m.* element (e.g. m.button) for the reference hover: grow 1%, lift 2px, dip on press. */
export const hoverLiftProps = {
  whileHover: { scale: 1.01, y: -2 },
  whileTap: { scale: 0.98 },
  transition: springHover,
} as const;
