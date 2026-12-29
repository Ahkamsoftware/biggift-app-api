"""
Seed script for RBAC initial data.

This script populates the database with:
1. Initial permissions
2. Initial roles
3. Role-permission mappings

Run with: python scripts/seed_rbac.py
"""

import asyncio
import sys
from pathlib import Path
import sys

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import AsyncSessionLocal
from app.users.models import User
from app.profiles.models import AdminProfile
from app.rbac.models import Role, Permission, RolePermission
from app.rbac.enums import RoleScope
from app.core.permissions import *


# Permission definitions
PERMISSIONS_DATA = [
    {
        "code": HERO_READ,
        "module": MODULE_HERO,
        "action": ACTION_READ,
        "description": "View the home hero section settings",
    },
    {
        "code": HERO_UPDATE,
        "module": MODULE_HERO,
        "action": ACTION_UPDATE,
        "description": "Edit the home hero draft and upload its images",
    },
    {
        "code": HERO_PUBLISH,
        "module": MODULE_HERO,
        "action": ACTION_PUBLISH,
        "description": "Publish the home hero to customers",
    },
    # Product permissions
    {
        "code": PRODUCT_CREATE,
        "module": MODULE_PRODUCT,
        "action": ACTION_CREATE,
        "description": "Create new products",
    },
    {
        "code": PRODUCT_READ,
        "module": MODULE_PRODUCT,
        "action": ACTION_READ,
        "description": "View product details",
    },
    {
        "code": PRODUCT_UPDATE,
        "module": MODULE_PRODUCT,
        "action": ACTION_UPDATE,
        "description": "Edit product information",
    },
    {
        "code": PRODUCT_DELETE,
        "module": MODULE_PRODUCT,
        "action": ACTION_DELETE,
        "description": "Remove products",
    },
    {
        "code": PRODUCT_APPROVE,
        "module": MODULE_PRODUCT,
        "action": ACTION_APPROVE,
        "description": "Approve pending products",
    },
    {
        "code": PRODUCT_PUBLISH,
        "module": MODULE_PRODUCT,
        "action": ACTION_PUBLISH,
        "description": "Make product visible to customers",
    },
    {
        "code": PRODUCT_ARCHIVE,
        "module": MODULE_PRODUCT,
        "action": ACTION_ARCHIVE,
        "description": "Archive discontinued products",
    },
    # Order permissions
    {
        "code": ORDER_CREATE,
        "module": MODULE_ORDER,
        "action": ACTION_CREATE,
        "description": "Create new orders",
    },
    {
        "code": ORDER_READ,
        "module": MODULE_ORDER,
        "action": "READ",
        "description": "View order details",
    },
    {
        "code": ORDER_UPDATE,
        "module": MODULE_ORDER,
        "action": "UPDATE_STATUS",
        "description": "Change order status",
    },
    {
        "code": ORDER_CANCEL,
        "module": MODULE_ORDER,
        "action": "CANCEL",
        "description": "Cancel orders",
    },
    {
        "code": ORDER_REFUND,
        "module": MODULE_ORDER,
        "action": "REFUND",
        "description": "Process refunds",
    },
    {
        "code": ORDER_SHIP,
        "module": MODULE_ORDER,
        "action": "SHIP",
        "description": "Mark as shipped",
    },
    # User permissions
    {
        "code": USER_CREATE,
        "module": MODULE_USER,
        "action": ACTION_CREATE,
        "description": "Create new users",
    },
    {
        "code": USER_READ,
        "module": MODULE_USER,
        "action": ACTION_READ,
        "description": "View user profiles",
    },
    {
        "code": USER_UPDATE,
        "module": MODULE_USER,
        "action": ACTION_UPDATE,
        "description": "Edit user information",
    },
    {
        "code": USER_DELETE,
        "module": MODULE_USER,
        "action": ACTION_DELETE,
        "description": "Deactivate users",
    },
    {
        "code": USER_INVITE,
        "module": MODULE_USER,
        "action": "INVITE",
        "description": "Send invitations",
    },
    {
        "code": USER_ASSIGN_ROLE,
        "module": MODULE_USER,
        "action": "ASSIGN_ROLE",
        "description": "Assign roles to users",
    },
    {
        "code": USER_REMOVE_ROLE,
        "module": MODULE_USER,
        "action": "REMOVE_ROLE",
        "description": "Remove roles from users",
    },
    {
        "code": USER_IMPERSONATE,
        "module": MODULE_USER,
        "action": "IMPERSONATE",
        "description": "Login as another user",
    },
    # Employee permissions
    {
        "code": EMPLOYEE_MANAGE,
        "module": "EMPLOYEE",
        "action": "MANAGE",
        "description": "Manage vendor employees",
    },
    {
        "code": EMPLOYEE_VIEW,
        "module": "EMPLOYEE",
        "action": "VIEW",
        "description": "View vendor employees",
    },
    # Vendor permissions
    {
        "code": VENDOR_CREATE,
        "module": MODULE_VENDOR,
        "action": ACTION_CREATE,
        "description": "Onboard new vendors",
    },
    {
        "code": VENDOR_READ,
        "module": MODULE_VENDOR,
        "action": ACTION_READ,
        "description": "View vendor details",
    },
    {
        "code": VENDOR_UPDATE,
        "module": MODULE_VENDOR,
        "action": ACTION_UPDATE,
        "description": "Edit vendor information",
    },
    {
        "code": VENDOR_APPROVE,
        "module": MODULE_VENDOR,
        "action": ACTION_APPROVE,
        "description": "Approve vendor applications",
    },
    {
        "code": VENDOR_SUSPEND,
        "module": MODULE_VENDOR,
        "action": "SUSPEND",
        "description": "Suspend vendor accounts",
    },
    # Content permissions
    {
        "code": CONTENT_CREATE,
        "module": MODULE_CONTENT,
        "action": ACTION_CREATE,
        "description": "Create marketing content",
    },
    {
        "code": CONTENT_READ,
        "module": MODULE_CONTENT,
        "action": ACTION_READ,
        "description": "View content",
    },
    {
        "code": CONTENT_UPDATE,
        "module": MODULE_CONTENT,
        "action": ACTION_UPDATE,
        "description": "Edit content",
    },
    {
        "code": CONTENT_DELETE,
        "module": MODULE_CONTENT,
        "action": ACTION_DELETE,
        "description": "Remove content",
    },
    {
        "code": CONTENT_PUBLISH,
        "module": MODULE_CONTENT,
        "action": ACTION_PUBLISH,
        "description": "Make content public",
    },
    {
        "code": CONTENT_REJECT,
        "module": MODULE_CONTENT,
        "action": ACTION_REJECT,
        "description": "Reject submitted content",
    },
    # Analytics permissions
    {
        "code": ANALYTICS_READ,
        "module": MODULE_ANALYTICS,
        "action": ACTION_READ,
        "description": "View analytics dashboards",
    },
    {
        "code": ANALYTICS_EXPORT,
        "module": MODULE_ANALYTICS,
        "action": ACTION_EXPORT,
        "description": "Export analytics data",
    },
    {
        "code": REPORT_GENERATE,
        "module": "REPORT",
        "action": "GENERATE",
        "description": "Generate custom reports",
    },
    # Role permissions
    {
        "code": ROLE_CREATE,
        "module": MODULE_ROLE,
        "action": ACTION_CREATE,
        "description": "Create new roles",
    },
    {
        "code": ROLE_READ,
        "module": MODULE_ROLE,
        "action": ACTION_READ,
        "description": "View role details",
    },
    {
        "code": ROLE_UPDATE,
        "module": MODULE_ROLE,
        "action": ACTION_UPDATE,
        "description": "Edit role information",
    },
    {
        "code": ROLE_DELETE,
        "module": MODULE_ROLE,
        "action": ACTION_DELETE,
        "description": "Delete roles",
    },
    {
        "code": ROLE_GRANT_PERMISSION,
        "module": MODULE_ROLE,
        "action": "GRANT_PERMISSION",
        "description": "Grant permissions to roles",
    },
    {
        "code": ROLE_REVOKE_PERMISSION,
        "module": MODULE_ROLE,
        "action": "REVOKE_PERMISSION",
        "description": "Revoke permissions from roles",
    },
    # Permission permissions
    {
        "code": PERMISSION_CREATE,
        "module": MODULE_PERMISSION,
        "action": ACTION_CREATE,
        "description": "Create new permissions",
    },
    {
        "code": PERMISSION_READ,
        "module": MODULE_PERMISSION,
        "action": ACTION_READ,
        "description": "View permission details",
    },
    {
        "code": PERMISSION_UPDATE,
        "module": MODULE_PERMISSION,
        "action": ACTION_UPDATE,
        "description": "Edit permission information",
    },
    # Audit permissions
    {
        "code": AUDIT_READ,
        "module": MODULE_AUDIT,
        "action": ACTION_READ,
        "description": "View audit logs",
    },
]


# Role definitions
ROLES_DATA = [
    # Admin roles
    {
        "name": "Platform Administrator",
        "code": "PLATFORM_ADMIN",
        "scope": RoleScope.ADMIN,
        "description": "Full platform management capabilities",
        "permissions": get_all_permissions(),  # All permissions
    },
    {
        "name": "Content Moderator",
        "code": "CONTENT_MODERATOR",
        "scope": RoleScope.ADMIN,
        "description": "Review and approve vendor-submitted content",
        "permissions": [
            PRODUCT_READ,
            PRODUCT_APPROVE,
            CONTENT_READ,
            CONTENT_PUBLISH,
            CONTENT_REJECT,
            VENDOR_READ,
        ],
    },
    {
        "name": "Analytics Viewer",
        "code": "ANALYTICS_VIEWER",
        "scope": RoleScope.ADMIN,
        "description": "Read-only access to platform analytics",
        "permissions": [
            ANALYTICS_READ,
            ANALYTICS_EXPORT,
            REPORT_GENERATE,
            PRODUCT_READ,
            ORDER_READ,
            VENDOR_READ,
        ],
    },
    # Vendor roles
    {
        "name": "Vendor Administrator",
        "code": "VENDOR_ADMIN",
        "scope": RoleScope.VENDOR,
        "description": "Manages vendor account and team",
        "permissions": [
            VENDOR_UPDATE,
            USER_INVITE,
            USER_REMOVE_ROLE,
            USER_ASSIGN_ROLE,
            USER_READ,
            PRODUCT_READ,
            ORDER_READ,
            ANALYTICS_READ,
            EMPLOYEE_MANAGE,
            EMPLOYEE_VIEW,
        ],
    },
    {
        "name": "Vendor Product Manager",
        "code": "VENDOR_PRODUCT_MGR",
        "scope": RoleScope.VENDOR,
        "description": "Manages product catalog",
        "permissions": [
            PRODUCT_CREATE,
            PRODUCT_READ,
            PRODUCT_UPDATE,
            PRODUCT_DELETE,
            CONTENT_CREATE,
            CONTENT_READ,
            CONTENT_UPDATE,
        ],
    },
    {
        "name": "Vendor Order Processor",
        "code": "VENDOR_ORDER_PROCESSOR",
        "scope": RoleScope.VENDOR,
        "description": "Processes and fulfills orders",
        "permissions": [ORDER_READ, ORDER_UPDATE, ORDER_SHIP, PRODUCT_READ],
    },
    {
        "name": "Vendor Content Creator",
        "code": "VENDOR_CONTENT_CREATOR",
        "scope": RoleScope.VENDOR,
        "description": "Creates marketing content",
        "permissions": [CONTENT_CREATE, CONTENT_READ, CONTENT_UPDATE, PRODUCT_READ],
    },
    {
        "name": "Vendor Viewer",
        "code": "VENDOR_VIEWER",
        "scope": RoleScope.VENDOR,
        "description": "Read-only access to vendor data",
        "permissions": [PRODUCT_READ, ORDER_READ, ANALYTICS_READ, CONTENT_READ],
    },
]


async def seed_permissions(session: AsyncSession) -> dict[str, Permission]:
    """Seed permissions and return mapping of code -> Permission"""
    print("Seeding permissions...")

    permission_map = {}

    for perm_data in PERMISSIONS_DATA:
        # Check if permission already exists
        from sqlalchemy import select

        result = await session.execute(
            select(Permission).where(Permission.code == perm_data["code"])
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"  ✓ Permission already exists: {perm_data['code']}")
            permission_map[perm_data["code"]] = existing
        else:
            permission = Permission(**perm_data)
            session.add(permission)
            await session.flush()
            permission_map[perm_data["code"]] = permission
            print(f"  + Created permission: {perm_data['code']}")

    await session.commit()
    print(f"✓ Seeded {len(permission_map)} permissions\n")

    return permission_map


async def seed_roles(
    session: AsyncSession, permission_map: dict[str, Permission]
) -> None:
    """Seed roles and their permission mappings"""
    print("Seeding roles...")

    for role_data in ROLES_DATA:
        # Extract permissions list
        permission_codes = role_data.pop("permissions")

        # Check if role already exists
        from sqlalchemy import select

        result = await session.execute(
            select(Role).where(Role.code == role_data["code"])
        )
        existing_role = result.scalar_one_or_none()

        if existing_role:
            print(f"  ✓ Role already exists: {role_data['code']}")
            role = existing_role
        else:
            role = Role(**role_data)
            session.add(role)
            await session.flush()
            print(f"  + Created role: {role_data['code']}")

        # Grant permissions to role
        for perm_code in permission_codes:
            permission = permission_map.get(perm_code)
            if not permission:
                print(f"    ⚠ Permission not found: {perm_code}")
                continue

            # Check if permission already granted
            result = await session.execute(
                select(RolePermission).where(
                    RolePermission.role_id == role.id,
                    RolePermission.permission_id == permission.id,
                )
            )
            existing_grant = result.scalar_one_or_none()

            if not existing_grant:
                role_permission = RolePermission(
                    role_id=role.id, permission_id=permission.id
                )
                session.add(role_permission)
                print(f"    + Granted permission: {perm_code}")

        await session.flush()

    await session.commit()
    print(f"✓ Seeded {len(ROLES_DATA)} roles\n")


async def main():
    """Main seed function"""
    print("=" * 60)
    print("RBAC Seed Script")
    print("=" * 60)
    print()

    async with AsyncSessionLocal() as session:
        try:
            # Seed permissions
            permission_map = await seed_permissions(session)

            # Seed roles
            await seed_roles(session, permission_map)

            print("=" * 60)
            print("✓ RBAC seed completed successfully!")
            print("=" * 60)

        except Exception as e:
            print(f"\n✗ Error during seeding: {e}")
            await session.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(main())
