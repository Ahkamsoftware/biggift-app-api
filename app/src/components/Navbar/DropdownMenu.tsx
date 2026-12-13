import React, { FC } from 'react'
import LiquidGlass from '@/components/ui/LiquidGlass'
import NavMenuPortal from './NavMenuPortal'

interface DropdownMenuProps {
  children: React.ReactNode
  className?: string
}

const DropdownMenu: FC<DropdownMenuProps> = ({ children, className }) => {
  return (
    <NavMenuPortal align="right">
      <LiquidGlass variant="menu" borderRadius={16} className={`p-1.5 w-60 ${className ?? ''}`}>
        {children}
      </LiquidGlass>
    </NavMenuPortal>
  )
}

export default DropdownMenu
