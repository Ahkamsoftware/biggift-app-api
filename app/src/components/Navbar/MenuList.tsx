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
        ? 'px-4 py-3 font-bold text-gray-800 cursor-default text-left'
        : 'px-4 py-3 rounded-xl bg-brand-600 text-white font-semibold cursor-default'
    }

    if (variant === 'login') {
      return `flex items-center gap-3 px-4 py-3 rounded-xl w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1 transition-all duration-200 ${
        item.active 
          ? 'bg-brand-600 text-white' 
          : 'text-gray-700 hover:bg-brand-600 hover:text-white'
      }`
    }

    if (variant === 'categories') {
      return `px-4 py-2.5 rounded-xl w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1 transition-all duration-200 font-medium ${
        item.active
          ? 'bg-brand-600 text-white'
          : 'text-gray-700 hover:bg-brand-600 hover:text-white transform hover:translate-x-1'
      }`
    }

    return `px-4 py-2.5 rounded-xl w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1 transition-all duration-200 font-medium ${
      item.active
        ? 'bg-brand-600/10 text-brand-600 font-semibold'
        : 'text-gray-700 hover:bg-brand-600 hover:text-white'
    }`
  }

  return (
    <div className="flex flex-col gap-0.5">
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
