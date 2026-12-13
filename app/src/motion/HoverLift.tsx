import React from "react";
import { m, type HTMLMotionProps } from "motion/react";
import { portal, springHover } from "./tokens";

interface HoverLiftProps extends HTMLMotionProps<"div"> {
  /** "calm" for portal cards: barely-there growth, no lift. */
  tone?: "storefront" | "calm";
  children?: React.ReactNode;
}

const TONES = {
  storefront: { hover: { scale: 1.01, y: -2 }, tap: { scale: 0.98 } },
  calm: { hover: { scale: portal.hoverScale }, tap: { scale: 0.99 } },
};

/** Cards and buttons grow slightly and lift on hover, and dip when pressed. */
export function HoverLift({ tone = "storefront", children, ...rest }: HoverLiftProps) {
  const t = TONES[tone];
  return (
    <m.div whileHover={t.hover} whileTap={t.tap} transition={springHover} {...rest}>
      {children}
    </m.div>
  );
}

export default HoverLift;
