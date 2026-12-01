from enum import Enum


class UserType(str, Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    ADMIN = "ADMIN"
    VENDOR_ADMIN = "VENDOR_ADMIN"
    VENDOR_EMPLOYEE = "VENDOR_EMPLOYEE"
    NORMAL_USER = "NORMAL_USER"


class UserStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    SUSPENDED = "SUSPENDED"
    PENDING_VERIFICATION = "PENDING_VERIFICATION"
    INVITE_SENT = "INVITE_SENT"  # Employee invited but hasn't set password yet
