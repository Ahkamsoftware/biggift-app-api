import React, { FC } from 'react'

interface DropdownMenuProps {
  children: React.ReactNode
  className?: string
}

const DropdownMenu: FC<DropdownMenuProps> = ({ children, className }) => {
  return (
    <div
      className={`absolute top-full mt-1 right-0 bg-white shadow-lg rounded-md border border-gray-100 z-50 w-60 ${className}`}
    >
      {children}
    </div>
  )
}

export default DropdownMenu
