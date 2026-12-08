import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"

import { cn } from "@/lib/utils"

/**
 * Shared checkbox: 20px soft-rounded box, brand red when checked.
 * The tick pops in and draws itself (styles: index.css, "Checkbox").
 * Supports checked="indeterminate" (shows a dash).
 */
const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      "ui-checkbox peer inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-gray-300 bg-white shadow-sm",
      "transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out",
      "hover:border-primary/60 active:scale-90",
      "focus-visible:outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/15",
      "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
      "data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground",
      "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-gray-300",
      className
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="ui-checkbox-indicator flex items-center justify-center text-current">
      {props.checked === "indeterminate" ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path className="ui-checkbox-mark" d="M3.5 8h9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path className="ui-checkbox-mark" d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = CheckboxPrimitive.Root.displayName

export { Checkbox }
