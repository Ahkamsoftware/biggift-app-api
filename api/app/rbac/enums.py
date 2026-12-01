from enum import Enum


class RoleScope(str, Enum):
    """
    Defines the scope of a role for multi-tenant safety.

    ADMIN: Platform-wide roles, can only be assigned to ADMIN users
    VENDOR: Tenant-scoped roles, can only be assigned to VENDOR users
    GLOBAL: Cross-cutting roles, can be assigned to any user type
    """

    ADMIN = "ADMIN"
    VENDOR = "VENDOR"
    GLOBAL = "GLOBAL"


class PermissionStatus(str, Enum):
    """
    Status of a permission.

    ACTIVE: Permission is active and enforced
    INACTIVE: Permission is disabled (not enforced)
    DEPRECATED: Permission is deprecated (for backward compatibility)
    """

    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    DEPRECATED = "DEPRECATED"
