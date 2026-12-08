import React from 'react'
import { Gift } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HeroImageCardProps {
  imageSrc: string
  badges?: string[]
  alt?: string
  className?: string
  padding?: string // allows customizing padding
}

export function HeroImageCard({
  imageSrc,
  badges = [],
  alt = 'Featured product',
  className,
  padding = 'm-4 sm:m-6 md:m-8', // responsive default padding
}: HeroImageCardProps) {
  return (
    <div className={cn('relative inline-block w-full', className)}>
      {/* Image with padding */}
      <div className={padding}>
        <img
          src={imageSrc}
          alt={alt}
          className="h-64 sm:h-80 md:h-96 lg:h-[400px] xl:h-[500px] w-full rounded-xl sm:rounded-2xl object-cover"
        />
      </div>

      {/* 24h Delivery Badge (floats left) */}
      {badges.includes('24h') && (
        <div className="absolute -left-0.5 sm:-left-1 top-1/2 -translate-y-1/2 rounded-lg sm:rounded-xl bg-primary px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 text-center text-primary-foreground shadow-xl">
          <div className="text-sm sm:text-base md:text-lg font-bold">24h</div>
          <div className="text-xs sm:text-xs font-semibold">Fast Delivery</div>
        </div>
      )}

      {/* Order Confirmed Notification (floats top-right) */}
      {badges.includes('Order Confirmed') && (
        <div className="absolute -top-2 sm:-top-4 right-3 sm:right-4 md:right-6 flex items-center gap-2 sm:gap-3 rounded-lg sm:rounded-xl bg-card px-2 sm:px-3 md:px-4 py-2 sm:py-3 shadow-lg">
          <div className="relative">
            <div className="h-2 w-2 sm:h-3 sm:w-3 rounded-full bg-success-600" />
            <div className="absolute inset-0 h-2 w-2 sm:h-3 sm:w-3 animate-ping rounded-full bg-success-600" />
          </div>
          <div>
            <div className="flex items-center gap-1 sm:gap-2">
              <img
                src="/lovable-uploads/four_dot.svg"
                alt="decor"
                className="h-3 w-3 sm:h-4 sm:w-4"
              />
              <span className="text-xs sm:text-sm font-semibold text-foreground">
                Order Confirmed
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Just Now</p>
          </div>
        </div>
      )}

      {/* Rating Badge (floats bottom-left) */}
      {badges.includes('Rating') && (
        <div className="absolute -bottom-0.5 sm:-bottom-1 left-3 sm:left-4 md:left-6 flex items-center gap-2 sm:gap-3 rounded-lg sm:rounded-xl bg-card px-2 sm:px-3 md:px-4 py-2 sm:py-3 shadow-lg">
          <div className="rounded-md sm:rounded-lg bg-brand-50 p-1.5 sm:p-2">
            <Gift className="h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-brand-600" />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="text-sm sm:text-base font-bold text-foreground">4.9/5</span>
              <span className="text-xs sm:text-sm font-semibold text-muted-foreground">
                Rating
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Fast Delivery</p>
          </div>
        </div>
      )}
    </div>
  )
}
