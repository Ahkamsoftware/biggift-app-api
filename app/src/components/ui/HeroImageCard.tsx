import React from 'react'
import { Gift } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HeroImageCardProps {
  /** props for the picture: src, and whatever else the caller needs on it */
  image: React.ImgHTMLAttributes<HTMLImageElement>
  delivery?: { value: React.ReactNode; label: React.ReactNode } | null
  order?: { title: React.ReactNode; text: React.ReactNode } | null
  rating?: { value: React.ReactNode; label: React.ReactNode; text: React.ReactNode } | null
  alt?: string
  className?: string
  padding?: string // allows customizing padding
}

export function HeroImageCard({
  image,
  delivery,
  order,
  rating,
  alt = 'Featured product',
  className,
  padding = 'm-4 sm:m-6 md:m-8', // responsive default padding
}: HeroImageCardProps) {
  return (
    <div className={cn('relative inline-block w-full', className)}>
      {/* Image with padding */}
      <div className={padding}>
        <img
          {...image}
          alt={alt}
          className="h-64 sm:h-80 md:h-96 lg:h-[400px] xl:h-[500px] w-full rounded-xl sm:rounded-2xl object-cover"
        />
      </div>

      {/* 24h Delivery Badge (floats left) */}
      {delivery && (
        <div className="absolute -left-0.5 sm:-left-1 top-1/2 -translate-y-1/2 rounded-lg sm:rounded-xl bg-primary px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 text-center text-primary-foreground shadow-xl">
          <div className="text-sm sm:text-base md:text-lg font-bold">{delivery.value}</div>
          <div className="text-xs sm:text-xs font-semibold">{delivery.label}</div>
        </div>
      )}

      {/* Order Confirmed Notification (floats top-right) */}
      {order && (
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
                {order.title}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{order.text}</p>
          </div>
        </div>
      )}

      {/* Rating Badge (floats bottom-left) */}
      {rating && (
        <div className="absolute -bottom-0.5 sm:-bottom-1 left-3 sm:left-4 md:left-6 flex items-center gap-2 sm:gap-3 rounded-lg sm:rounded-xl bg-card px-2 sm:px-3 md:px-4 py-2 sm:py-3 shadow-lg">
          <div className="rounded-md sm:rounded-lg bg-brand-50 p-1.5 sm:p-2">
            <Gift className="h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-brand-600" />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="text-sm sm:text-base font-bold text-foreground">{rating.value}</span>
              <span className="text-xs sm:text-sm font-semibold text-muted-foreground">
                {rating.label}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{rating.text}</p>
          </div>
        </div>
      )}
    </div>
  )
}
