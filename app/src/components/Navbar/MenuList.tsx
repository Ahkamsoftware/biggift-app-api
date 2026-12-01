import React, { FC } from 'react'

interface MenuItem {
  label: string
  icon?: React.FC
  active?: boolean
  isHeader?: boolean
  onClick?: () => void
}

interface MenuListProps {
  items: MenuItem[]
  variant?: 'login' | 'categories' | 'dropdown'
}

const MenuList: FC<MenuListProps> = ({ items, variant = 'dropdown' }) => {
  const getItemStyles = (item: MenuItem, variant: string) => {
    if (item.isHeader) {
      return variant === 'categories' 
        ? 'px-6 py-4 bg-gray-50 font-bold text-gray-800 cursor-default text-left border-b-2 border-gray-200'
        : 'px-4 py-3 bg-red-600 text-white font-semibold cursor-default'
    }

    if (variant === 'login') {
      return `flex items-center gap-3 px-4 py-4 w-full text-left focus:outline-none transition-all duration-200 ${
        item.active 
          ? 'bg-red-600 text-white' 
          : 'text-gray-700 hover:bg-red-600 hover:text-white'
      }`
    }

    if (variant === 'categories') {
      return `px-6 py-3 w-full text-left focus:outline-none transition-all duration-200 border-b border-gray-50 last:border-b-0 font-medium ${
        item.active
          ? 'bg-red-600 text-white'
          : 'text-gray-700 hover:bg-red-600 hover:text-white transform hover:translate-x-1'
      }`
    }

    return `px-4 py-3 w-full text-left focus:outline-none transition-all duration-200 border-b border-gray-100 last:border-b-0 font-medium ${
      item.active
        ? 'bg-red-50 text-red-600 font-semibold'
        : 'text-gray-700 hover:bg-red-600 hover:text-white'
    }`
  }

  return (
    <div className="flex flex-col">
      {items.map(({ label, icon: Icon, active, isHeader, onClick }, idx) => (
        <button
          key={idx}
          onClick={onClick}
          disabled={isHeader}
          className={getItemStyles({ label, icon: Icon, active, isHeader }, variant)}
        >
          {Icon && <Icon />}
          <span className="truncate text-left">{label}</span>
        </button>
      ))}
    </div>
  )
}

export default MenuList
