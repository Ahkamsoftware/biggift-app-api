import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface NavMenuPortalProps {
  /** Which edge of the trigger the panel lines up with. */
  align?: "left" | "right";
  /** Gap below the trigger (px). */
  offset?: number;
  children: React.ReactNode;
}

/**
 * Renders a header dropdown on <body>, fixed just under its trigger (the
 * nearest positioned parent).
 *
 * Why: glass blurs only what is behind it inside its "backdrop root". Inside
 * the fixed header, Safari and Firefox stop the blur at the header itself, so
 * the page behind the menu stayed sharp. On <body> the menu blurs the real page
 * in every browser. React still treats the portal as inside its trigger, so
 * hover-to-open / leave-to-close keep working; the click-outside handler skips
 * anything marked data-nav-portal. Keyboard order is bridged by hand: Tab from
 * the trigger enters the menu, Tab past its last item moves on to the next
 * header control, Shift+Tab from the first item returns to the trigger.
 */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const focusables = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.closest("[hidden]"));
export function NavMenuPortal({ align = "left", offset = 12, children }: NavMenuPortalProps) {
  const marker = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null);

  useLayoutEffect(() => {
    const anchor = marker.current?.parentElement;
    if (!anchor) return;
    const update = () => {
      const r = anchor.getBoundingClientRect();
      setPos(
        align === "left"
          ? { top: r.bottom + offset, left: r.left }
          : { top: r.bottom + offset, right: window.innerWidth - r.right }
      );
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, [align, offset]);

  // Tab from the trigger goes into the menu (it lives at the end of <body>)
  useEffect(() => {
    const anchor = marker.current?.parentElement;
    if (!anchor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || e.shiftKey || !panel.current) return;
      const first = focusables(panel.current)[0];
      if (first) {
        e.preventDefault();
        first.focus();
      }
    };
    anchor.addEventListener("keydown", onKey);
    return () => anchor.removeEventListener("keydown", onKey);
  }, [pos]);

  // closing while focus is inside the menu (Escape, a click) returns it to the
  // trigger; a layout effect, so this runs before React removes the panel
  useLayoutEffect(() => {
    const anchor = marker.current?.parentElement;
    const node = panel.current;
    return () => {
      if (anchor && node && node.contains(document.activeElement)) focusables(anchor)[0]?.focus();
    };
  }, [pos]);

  const onPanelKey = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !panel.current) return;
    const anchor = marker.current?.parentElement;
    if (!anchor) return;
    const items = focusables(panel.current);
    const atEnd = !e.shiftKey && document.activeElement === items[items.length - 1];
    const atStart = e.shiftKey && document.activeElement === items[0];
    if (atStart) {
      e.preventDefault();
      focusables(anchor)[0]?.focus();
    } else if (atEnd) {
      // next focusable after the trigger, outside this menu
      const all = focusables(document).filter((el) => !panel.current!.contains(el));
      const inAnchor = all.filter((el) => anchor.contains(el));
      const next = all[all.indexOf(inAnchor[inAnchor.length - 1]) + 1];
      if (next) {
        e.preventDefault();
        next.focus();
      }
    }
  };

  return (
    <>
      <span ref={marker} hidden />
      {pos &&
        createPortal(
          <div ref={panel} data-nav-portal="" className="fixed z-[60]" style={pos} onKeyDown={onPanelKey}>
            {children}
          </div>,
          document.body
        )}
    </>
  );
}

export default NavMenuPortal;
