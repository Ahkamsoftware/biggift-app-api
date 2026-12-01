import React, { FC } from 'react'
import MenuToggle from './MenuToggle'
import DropdownMenu from './DropdownMenu'
import MenuList from './MenuList'
import {
  IconUser,
  IconClientAdmin,
  IconEmployee,
  IconProfile,
} from './icons'

interface NavbarMenuProps {
  isOpen: boolean
  onClose: () => void
  onToggle: () => void
}

const menuItems = [
  { label: 'Normal user Login', icon: IconUser, active: false },
  { label: 'Client Admin Login', icon: IconClientAdmin, active: false },
  { label: 'Employee Login', icon: IconEmployee, active: false },
  { label: 'My Profile', icon: IconProfile, active: false },
]

const NavbarMenu: FC<NavbarMenuProps> = ({ isOpen, onClose, onToggle }) => {
  return (
    <div className="relative">
      <div className="flex items-center gap-1 cursor-pointer select-none" onClick={onToggle}>
        <span className="text-gray-700 font-medium">Login</span>
        <MenuToggle onClick={onToggle} />
      </div>
      {isOpen && (
        <DropdownMenu className="w-64">
          <MenuList
            items={menuItems.map((item) => ({
              ...item,
              onClick: () => {
                onClose()
                // Add navigation logic here
              },
            }))}
            variant="login"
          />
        </DropdownMenu>
      )}
    </div>
  )
}

export default NavbarMenu
