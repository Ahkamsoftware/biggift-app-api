import React, { useContext, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { UNSAFE_LocationContext, useLocation, useOutlet } from "react-router-dom";
import { pageFade, portal } from "./tokens";
import { scrollForLocation } from "./scroll";

/**
 * Gives a page the location it was opened with. While a page fades out the
 * router has already moved on; without this the exiting page would see the
 * new URL (a route guard on it would redirect again, nested <Routes> would
 * re-match). Same-path changes (?query, #hash) still pass through live.
 */
function FrozenLocation({ children }: { children: React.ReactNode }) {
  const live = useContext(UNSAFE_LocationContext);
  const [mine] = useState(live);
  const value = live.location.pathname === mine.location.pathname ? live : mine;
  return <UNSAFE_LocationContext.Provider value={value}>{children}</UNSAFE_LocationContext.Provider>;
}

/**
 * Route outlet with an exit/enter transition keyed by pathname.
 * - storefront: the old page fades out (150ms), then the new page fades in and
 *   its own Reveal / FlipText effects build it up, as on the reference site.
 * - calm (portals): a short fade + 12px rise, no build-up.
 * The scroll reset waits for the exit, so the old page never jumps mid-fade.
 * useOutlet() keeps each page's own element, so the exiting page doesn't
 * re-render as the new route.
 */
export function RouteTransition({ tone = "storefront" }: { tone?: "storefront" | "calm" }) {
  const location = useLocation();
  const outlet = useOutlet();
  const calm = tone === "calm";

  return (
    // No initial={false}: it would also switch off the first page's own
    // reveal / flip-in animations (presence passes it down to every child).
    <AnimatePresence mode="wait" onExitComplete={() => scrollForLocation(location.hash)}>
      <m.div
        key={location.pathname}
        initial={calm ? { opacity: 0, y: portal.offset } : { opacity: 0 }}
        animate={{ opacity: 1, y: 0, transition: calm ? portal.transition : pageFade }}
        exit={{ opacity: 0, transition: pageFade }}
      >
        <FrozenLocation>{outlet}</FrozenLocation>
      </m.div>
    </AnimatePresence>
  );
}

/** Portal content area (no exit wait): fade + small rise each time the page changes. */
export function PortalContent({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pathname } = useLocation();
  return (
    <m.div
      key={pathname}
      className={className}
      initial={{ opacity: 0, y: portal.offset }}
      animate={{ opacity: 1, y: 0 }}
      transition={portal.transition}
    >
      {children}
    </m.div>
  );
}
