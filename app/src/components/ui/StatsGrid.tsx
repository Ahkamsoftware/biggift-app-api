import FlipText from '@/motion/FlipText'
import React from 'react'
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Stat {
  icon: LucideIcon
  value: React.ReactNode
  label: React.ReactNode
  color: 'red' | 'yellow' | 'green'
  badge?: React.ReactNode
}

interface StatsGridProps {
  stats: Stat[]
  className?: string
}

export function StatsGrid({ stats, className }: StatsGridProps) {
  const getBgColor = (color: string) => {
    const map = {
      red: 'bg-brand-50',
      yellow: 'bg-yellow-50',
      green: 'bg-green-50',
    }
    return map[color as keyof typeof map] || map.red
  }

  const getIconColor = (color: string) => {
    const map = {
      red: 'text-brand-600',
      yellow: 'text-yellow-500',
      green: 'text-green-500',
    }
    return map[color as keyof typeof map] || map.red
  }

  return (
    <div className={cn('grid grid-cols-1 gap-4 sm:gap-6 lg:gap-4 xl:gap-6 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {stats.map(({ icon: Icon, value, label, color, badge }, i) => (
        <div key={i} className="flex items-center gap-2 sm:gap-3">
          {/* Icon with background + optional badge */}
          <div
            className={cn(
              'relative flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg flex-shrink-0',
              getBgColor(color)
            )}
          >
            <Icon className={cn('h-4 w-4 sm:h-5 sm:w-5', getIconColor(color))} />
            {badge && <div className="absolute -top-1 -right-1">{badge}</div>}
          </div>

          {/* Value + Label */}
          <div className="text-left">
            {typeof value === 'string'
              ? <FlipText as="h3" startDelay={0.5 + i * 0.2} className="text-lg sm:text-xl font-bold text-foreground">{value}</FlipText>
              : <h3 className="text-lg sm:text-xl font-bold text-foreground">{value}</h3>}
            <p className="text-xs sm:text-sm font-medium text-muted-foreground leading-tight">{label}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
