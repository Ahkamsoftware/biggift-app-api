import React from "react";
import BiggyMascot, { type BiggyMood } from "@/components/Floating/BiggyMascot";
import { cn } from "@/lib/utils";

const MASCOT_SIZE = { sm: 48, md: 72, lg: 88 } as const;

export interface EmptyStateProps {
  /** Short, bold line: what's empty ("Your cart is empty"). */
  title: string;
  /** Friendly follow-up in BIGGY's voice, specific to this list. */
  description?: React.ReactNode;
  /** Optional next step: a Button / Link that gets the user moving. */
  action?: React.ReactNode;
  /** sm for cards, popovers and table rows; md (default) for sections; lg for whole pages. */
  size?: keyof typeof MASCOT_SIZE;
  /** idle = nothing here yet; thinking = nothing matches the search/filters. */
  mood?: BiggyMood;
  className?: string;
}

/**
 * The app-wide empty state, modelled on the shopping cart's: BIGGY, a bold title,
 * one friendly line and (optionally) a way forward. Fades in; respects reduced motion.
 */
export function EmptyState({ title, description, action, size = "md", mood = "idle", className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center px-4",
        size === "sm" ? "py-6" : size === "lg" ? "py-16" : "py-10",
        "animate-in fade-in-0 zoom-in-95 duration-300 motion-reduce:animate-none",
        className,
      )}
    >
      <BiggyMascot size={MASCOT_SIZE[size]} mood={mood} />
      <p
        className={cn(
          "text-foreground font-semibold mt-3",
          size === "lg" ? "text-base sm:text-lg" : "text-sm sm:text-base",
        )}
      >
        {title}
      </p>
      {description && (
        <p className="text-muted-foreground text-xs sm:text-sm mt-1 max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

export default EmptyState;
