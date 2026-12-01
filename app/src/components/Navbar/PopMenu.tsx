import React, { FC } from 'react'

interface PopMenuProps {
  children: React.ReactNode
  className?: string
}

const PopMenu: FC<PopMenuProps> = ({ children, className }) => {
  return (
    <div
      className={`absolute top-16 right-8 bg-white shadow-lg rounded-md border border-gray-200 z-50 w-64 ${className}`}
    >
      {children}
    </div>
  )
}

export default PopMenu
