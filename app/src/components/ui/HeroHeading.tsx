import React from 'react'
import { cn } from '@/lib/utils'
import FlipText from '@/motion/FlipText'

interface HeroHeadingProps {
  title: React.ReactNode
  highlight: React.ReactNode
  className?: string
}

export function HeroHeading({ title, highlight, className }: HeroHeadingProps) {
  return (
    <div className={cn('relative', className)}>
      {/* Decorative logo placed absolutely before the heading */}
      <div className="absolute -left-3 top-2 sm:-left-4 sm:top-3 md:-left-6 md:top-5">
        <img
          src="/lovable-uploads/four_dot.svg"
          alt="Decorative Logo"
          className="h-1.5 w-1.5 sm:h-2 sm:w-2 md:h-4 md:w-4 lg:h-5 lg:w-5"
        />
      </div>
      <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight tracking-tight text-foreground">
        {typeof title === 'string' ? <FlipText onMount startDelay={0.3}>{title}</FlipText> : title}
        <br />
        {typeof highlight === 'string' ? <FlipText onMount startDelay={0.7} className="text-primary">{highlight}</FlipText> : <span className="text-primary">{highlight}</span>}
      </h1>
    </div>
  )
}
