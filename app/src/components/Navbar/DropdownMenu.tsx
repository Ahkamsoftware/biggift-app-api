import React, { FC } from 'react'
import LiquidGlass from '@/components/ui/LiquidGlass'

interface DropdownMenuProps {
  children: React.ReactNode
  className?: string
}

const DropdownMenu: FC<DropdownMenuProps> = ({ children, className }) => {
  return (
    <LiquidGlass
      variant="prominent"
      borderRadius={16}
      className={`absolute top-full mt-3 right-0 p-1.5 z-50 w-60 ${className ?? ''}`}
    >
      {children}
    </LiquidGlass>
  )
}

export default DropdownMenu
