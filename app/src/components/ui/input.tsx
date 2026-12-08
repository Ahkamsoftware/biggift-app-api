import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Shared text input. Sizes match <Dropdown> so fields line up in forms:
 *   sm = toolbars / filters, md = default (admin, dialogs), lg = public forms.
 * Pass `error` to show the red error border.
 */
export interface InputProps extends Omit<React.ComponentProps<"input">, "size"> {
  size?: "sm" | "md" | "lg";
  error?: boolean;
}

const sizeClasses: Record<NonNullable<InputProps["size"]>, string> = {
  sm: "h-9 px-3 text-xs md:text-xs",
  md: "h-10 px-3 py-2 text-base md:text-sm",
  lg: "h-12 px-4 py-3 rounded-xl text-base md:text-sm",
};

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, size = "md", error, ...props }, ref) => {
    return (
      <input
        type={type}
        aria-invalid={error || undefined}
        className={cn(
          "flex w-full rounded-md border border-input bg-background ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground transition-[border-color,box-shadow] focus-visible:outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50",
          sizeClasses[size],
          error && "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
