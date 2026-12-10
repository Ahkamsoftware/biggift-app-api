import React from "react";
import { cn } from "@/lib/utils";

/**
 * Pieces of the gift CTA buttons (styles: "Gift CTAs" in index.css, behaviour: lib/celebrate.ts).
 * Most callers use <Button gift="unwrap" | "ribbon" | "fly">, which adds these automatically.
 */

/** Gift box icon whose lid lifts on hover and pops off on click (unwrap). Uses currentColor. */
export function UnwrapGiftIcon({ className }: { className?: string }) {
  return (
    <svg className={cn("gift-icon", className)} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <g className="gift-bow">
        <path d="M12 7 C9 2,4 3,6 6 C7 7.5,10 7.3,12 7Z" fill="currentColor" />
        <path d="M12 7 C15 2,20 3,18 6 C17 7.5,14 7.3,12 7Z" fill="currentColor" />
      </g>
      <rect className="gift-lid" x="3" y="7" width="18" height="4.5" rx="1.2" fill="currentColor" />
      <rect x="4.5" y="12" width="15" height="9" rx="1.2" fill="currentColor" opacity=".9" />
      <rect x="10.8" y="12" width="2.4" height="9" fill="var(--gift-stripe, #DA251C)" opacity=".55" />
    </svg>
  );
}

/** Ribbon bands, shine and the bow that ties itself (ribbon). Place inside a .gift-ribbon button. */
export function RibbonParts() {
  return (
    <>
      <span className="gift-ribbon-clip" aria-hidden="true">
        <span className="gift-ribbon-shine" />
      </span>
      <svg className="gift-ribbon-tie" viewBox="0 0 34 20" aria-hidden="true" focusable="false">
        <path d="M17 12 C11 1,2 3,5 9 C7 13,13 12.5,17 12Z" fill="#B51E17" />
        <path d="M17 12 C23 1,32 3,29 9 C27 13,21 12.5,17 12Z" fill="#B51E17" />
        <path d="M17 12 L12 20 M17 12 L22 20" stroke="#B51E17" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="17" cy="11.5" r="3" fill="#E8463D" />
      </svg>
    </>
  );
}
