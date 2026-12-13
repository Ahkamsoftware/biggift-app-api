import React from 'react'
import { ArrowRight, Grid3X3 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { unwrapGift } from '@/lib/celebrate'
import { UnwrapGiftIcon } from './gift-cta'
import { m } from 'motion/react'
import { hoverLiftProps } from '@/motion/tokens'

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
      <m.button
        {...hoverLiftProps}
        onClick={(e) => {
          unwrapGift(e.currentTarget)
          onPrimaryClick?.()
        }}
        className="gift-unwrap inline-flex items-center gap-1.5 sm:gap-2 rounded-md bg-primary px-4 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 text-sm sm:text-base font-medium text-primary-foreground shadow transition-[background-color,box-shadow] hover:bg-primary/90 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
        aria-label={primaryLabel}
      >
        <UnwrapGiftIcon className="h-4 w-4 sm:h-5 sm:w-5" />
        <span className="whitespace-nowrap">{primaryLabel}</span><ArrowRight className="gift-arrow h-4 w-4 sm:h-5 sm:w-5" />
      </m.button>

      {/* Secondary Button */}
      <m.button
        {...hoverLiftProps}
        onClick={onSecondaryClick}
        className="inline-flex items-center gap-1.5 sm:gap-2 rounded-md border-2 border-border bg-background px-4 sm:px-5 md:px-6 py-2 sm:py-2.5 md:py-3 text-sm sm:text-base font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground hover:border-border/80 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
        aria-label={secondaryLabel}
      >
        <Grid3X3 className="h-3 w-3 sm:h-4 sm:w-4" />
        <span className="whitespace-nowrap">{secondaryLabel}</span>
      </m.button>
    </div>
  )
}
