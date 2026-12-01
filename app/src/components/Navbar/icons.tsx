import { FC } from 'react'
import { IconType } from 'react-icons'
import { FaUserAlt, FaBuilding, FaUsers, FaUserCircle, FaChevronDown } from 'react-icons/fa'

// Export icons as React components for reuse
export const IconUser: FC = () => <FaUserAlt />
export const IconClientAdmin: FC = () => <FaBuilding />
export const IconEmployee: FC = () => <FaUsers />
export const IconProfile: FC = () => <FaUserCircle />
export const IconChevronDown: FC = () => <FaChevronDown />
