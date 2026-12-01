import React from 'react'
import { ArrowRight, Gift, Grid3X3 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HeroActionsProps {
  primaryLabel: string
  secondaryLabel: string
  onPrimaryClick?: () => void
  onSecondaryClick?: () => void
  className?: string
}

export function HeroActions({
  primaryLabel,
  secondaryLabel,
  onPrimaryClick,
  onSecondaryClick,
  className,
}: HeroActionsProps) {
  return (
    <div className={cn('flex flex-col gap-2 sm:gap-3 sm:flex-row', className)}>
      {/* Primary Button */}
      <button
        onClick={onPrimaryClick}
        className="inline-flex items-center gap-1.5 sm:gap-2 rounded-md bg-primary px-4 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 text-sm sm:text-base font-medium text-primary-foreground shadow transition-all hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
        aria-label={primaryLabel}
      >
        <Gift className="h-3 w-3 sm:h-4 sm:w-4" />
        <span className="whitespace-nowrap">{primaryLabel}</span><ArrowRight />
      </button>

      {/* Secondary Button */}
      <button
        onClick={onSecondaryClick}
        className="inline-flex items-center gap-1.5 sm:gap-2 rounded-md border-2 border-border bg-background px-4 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 text-sm sm:text-base font-medium text-foreground transition-all hover:bg-accent hover:text-accent-foreground hover:border-border/80 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
        aria-label={secondaryLabel}
      >
        <Grid3X3 className="h-3 w-3 sm:h-4 sm:w-4" />
        <span className="whitespace-nowrap">{secondaryLabel}</span>
      </button>
    </div>
  )
}
