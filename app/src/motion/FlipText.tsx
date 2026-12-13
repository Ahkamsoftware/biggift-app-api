import React from "react";
import { m, useReducedMotion, type Variants } from "motion/react";
import { letterStagger, perspective, springText } from "./tokens";

type Tag = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";

interface FlipTextProps {
  /** Plain text only: it is split into letters. */
  children: string;
  as?: Tag;
  className?: string;
  /** Seconds before the first letter moves (stagger groups: 0.1, 0.3, 0.5, 0.7). */
  startDelay?: number;
  /** Play on mount (above the fold) instead of when scrolled into view. */
  onMount?: boolean;
  /** Replay every time it re-enters the viewport (default: once). */
  repeat?: boolean;
}

const letter: Variants = {
  hidden: { opacity: 0, rotateX: 90 },
  show: (delay: number) => ({ opacity: 1, rotateX: 0, transition: { ...springText, delay } }),
};

/** Reduced motion: letters fade in place, no flip. */
const letterStill: Variants = {
  hidden: { opacity: 0 },
  show: (delay: number) => ({ opacity: 1, transition: { duration: 0.3, delay } }),
};

/**
 * Letters flip up from 90° one after another, the way headings and stats
 * appear on the reference site. Screen readers get the full text once from a
 * visually hidden copy; the letter spans are hidden from them.
 */
export function FlipText({
  children,
  as = "span",
  className,
  startDelay = 0.1,
  onMount = false,
  repeat = false,
}: FlipTextProps) {
  const MTag = m[as] as typeof m.span;
  const reduce = useReducedMotion();
  const words = children.split(/(\s+)/);
  // Short text (stats, two-word titles) uses the full 0.05s per letter; long
  // headings compress the stagger so the whole line lands within ~0.8s.
  const letters = children.replace(/\s+/g, "").length;
  const stagger = Math.min(letterStagger, 0.8 / Math.max(letters, 1));
  let index = 0;

  const trigger = onMount
    ? { initial: "hidden", animate: "show" }
    : { initial: "hidden", whileInView: "show", viewport: { once: !repeat, amount: 0 } };

  return (
    <MTag className={className} style={{ perspective }} {...trigger}>
      {/* what assistive tech reads; the animated letters below are hidden from it */}
      <span className="sr-only">{children}</span>
      {words.map((word, w) =>
        /^\s+$/.test(word) ? (
          <span key={w} aria-hidden="true">{word}</span>
        ) : (
          <span key={w} aria-hidden="true" style={{ display: "inline-block", whiteSpace: "nowrap" }}>
            {Array.from(word).map((ch, c) => (
              <m.span
                key={c}
                variants={reduce ? letterStill : letter}
                custom={startDelay + index++ * stagger}
                style={{ display: "inline-block", transformOrigin: "50% 100%" }}
              >
                {ch}
              </m.span>
            ))}
          </span>
        )
      )}
    </MTag>
  );
}

export default FlipText;
