import React, { FC, ReactNode } from 'react'

interface NavbarItemProps {
  children: ReactNode
  onClick?: () => void
  active?: boolean
  className?: string
}

const NavbarItem: FC<NavbarItemProps> = ({ children, onClick, active, className }) => {
  return (
    <div
      onClick={onClick}
      className={`cursor-pointer select-none whitespace-nowrap flex items-center px-3 py-2 rounded-md text-sm font-medium ${
        active ? 'text-brand-600 font-semibold' : 'text-gray-700 hover:text-brand-600'
      } ${className}`}
      role="menuitem"
    >
      {children}
    </div>
  )
}

export default NavbarItem
