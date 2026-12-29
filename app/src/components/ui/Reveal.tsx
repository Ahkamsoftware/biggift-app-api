import ErrorBoundary from "@/components/ErrorBoundary";
import React, { useState } from "react";
import { m, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";
import { heroDelay, revealDelay, revealMargin, revealOffset, springReveal } from "@/motion/tokens";

interface RevealProps extends Omit<HTMLMotionProps<"div">, "children"> {
  /** Extra delay in ms, for staggering neighbours. */
  delay?: number;
  /** Above-the-fold content: animate on page load instead of on scroll. */
  hero?: boolean;
  children?: React.ReactNode;
}

/**
 * Slides content up 100px and fades it in the first time it scrolls into view:
 * once its top edge passes 75% of the way down the screen. (A "50% visible"
 * rule, as on the reference, never fires for sections taller than the screen,
 * including ones that grow when their data loads.) `hero` plays on load.
 * Reduced-motion users get a fade in place.
 */
export function Reveal({ delay = 0, hero = false, className, style, children, ...rest }: RevealProps) {
  // drives the CSS cascade for children marked .reveal-child (see index.css)
  const [inView, setInView] = useState(hero);
  const reduce = useReducedMotion();

  const transition = { ...springReveal, delay: (hero ? heroDelay : revealDelay) + delay / 1000 };
  const trigger = hero
    ? { animate: { opacity: 1, y: 0 } }
    : {
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0, margin: revealMargin },
        onViewportEnter: () => setInView(true),
      };

  return (
    <m.div
      className={cn("reveal-motion", inView && "in-view", className)}
      initial={{ opacity: 0, y: reduce ? 0 : revealOffset }}
      transition={transition}
      // no transformPerspective: a leftover transform would make the section the
      // containing block for fixed children (modals); the slide needs no depth
      style={style}
      {...trigger}
      {...rest}
    >
      {/* one broken section must not take the page down */}
      <ErrorBoundary compact>{children}</ErrorBoundary>
    </m.div>
  );
}

export default Reveal;
