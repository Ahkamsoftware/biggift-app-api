import React from 'react'
import { cn } from '@/lib/utils'

interface HeroDescriptionProps {
  text: React.ReactNode
  maxWidth?: string
  className?: string
}

export function HeroDescription({ text, maxWidth = 'max-w-lg', className }: HeroDescriptionProps) {
  return (
    <p className={cn('text-base sm:text-lg md:text-xl lg:text-xl leading-relaxed text-muted-foreground', maxWidth, className)}>
      {text}
    </p>
  )
}
