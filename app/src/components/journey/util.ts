import { useTransform, type MotionValue } from "motion/react";

/** Scene number as shown: 01, 02 … */
export const sceneNumber = (i: number) => String(i + 1).padStart(2, "0");

/** Scroll a chapter into view and move keyboard focus to its heading. */
export function jumpTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  // html { scroll-behavior: smooth } applies unless the user prefers reduced motion
  el.scrollIntoView({ block: "start" });
  history.replaceState(null, "", `#${id}`);
  el.querySelector<HTMLElement>("[data-chapter-heading]")?.focus({ preventScroll: true });
}

/** 0→1 while scroll progress `p` moves from `a` to `b`. */
export function useSeg(p: MotionValue<number>, a: number, b: number) {
  return useTransform(p, [a, b], [0, 1], { clamp: true });
}
