import React from "react";
import { LazyMotion, MotionConfig } from "motion/react";

const loadFeatures = () => import("./features").then((mod) => mod.default);

/**
 * App-wide motion setup.
 * - LazyMotion loads the animation engine as a separate chunk (domAnimation); `strict` makes any stray
 *   full `motion.*` component throw in development, so everything uses `m.*`.
 * - reducedMotion="user": people with "reduce motion" switched on get no movement.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

export default MotionProvider;
