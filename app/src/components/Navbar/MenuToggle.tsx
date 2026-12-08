import React, { FC } from 'react'
import { IconChevronDown } from './icons'

interface MenuToggleProps {
  onClick: () => void
  ariaControls?: string
  ariaExpanded?: boolean
}

const MenuToggle: FC<MenuToggleProps> = ({ onClick, ariaControls, ariaExpanded }) => (
  <button
    onClick={onClick}
    aria-haspopup="true"
    aria-controls={ariaControls}
    aria-expanded={ariaExpanded}
    className="p-1 ml-1 text-gray-600 hover:text-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600 rounded"
  >
    <IconChevronDown />
  </button>
)

export default MenuToggle
