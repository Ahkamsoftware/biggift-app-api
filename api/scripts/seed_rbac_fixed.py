"""
Simplified RBAC Seed Script (Fixed Version)

This script populates the database with:
1. Initial permissions
2. Initial roles
3. Role-permission mappings

Run with: python scripts/seed_rbac_fixed.py
"""

import asyncio
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
from app.core.config import settings

# Import User model first to ensure foreign key references work
from app.users.models import User

# Now import RBAC models
from app.rbac.models import Role, Permission, RolePermission
from app.rbac.enums import RoleScope


# Permission definitions (simplified - just the data)
PERMISSIONS_DATA = [
    # Product permissions
    ("PRODUCT:CREATE", "PRODUCT", "CREATE", "Create new products"),
    ("PRODUCT:READ", "PRODUCT", "READ", "View product details"),
    ("PRODUCT:UPDATE", "PRODUCT", "UPDATE", "Edit product information"),
    ("PRODUCT:DELETE", "PRODUCT", "DELETE", "Remove products"),
    ("PRODUCT:APPROVE", "PRODUCT", "APPROVE", "Approve pending products"),
    ("PRODUCT:PUBLISH", "PRODUCT", "PUBLISH", "Make product visible to customers"),
    ("PRODUCT:ARCHIVE", "PRODUCT", "ARCHIVE", "Archive discontinued products"),
    # Order permissions
    ("ORDER:CREATE", "ORDER", "CREATE", "Create new orders"),
    ("ORDER:READ", "ORDER", "READ", "View order details"),
    ("ORDER:UPDATE_STATUS", "ORDER", "UPDATE_STATUS", "Change order status"),
    ("ORDER:CANCEL", "ORDER", "CANCEL", "Cancel orders"),
    ("ORDER:REFUND", "ORDER", "REFUND", "Process refunds"),
    ("ORDER:SHIP", "ORDER", "SHIP", "Mark as shipped"),
    # User permissions
    ("USER:CREATE", "USER", "CREATE", "Create new users"),
    ("USER:READ", "USER", "READ", "View user profiles"),
    ("USER:UPDATE", "USER", "UPDATE", "Edit user information"),
    ("USER:DELETE", "USER", "DELETE", "Deactivate users"),
    ("USER:INVITE", "USER", "INVITE", "Send invitations"),
    ("USER:ASSIGN_ROLE", "USER", "ASSIGN_ROLE", "Assign roles to users"),
    ("USER:REMOVE_ROLE", "USER", "REMOVE_ROLE", "Remove roles from users"),
    ("USER:IMPERSONATE", "USER", "IMPERSONATE", "Login as another user"),
    # Vendor permissions
    ("VENDOR:CREATE", "VENDOR", "CREATE", "Onboard new vendors"),
    ("VENDOR:READ", "VENDOR", "READ", "View vendor details"),
    ("VENDOR:UPDATE", "VENDOR", "UPDATE", "Edit vendor information"),
    ("VENDOR:APPROVE", "VENDOR", "APPROVE", "Approve vendor applications"),
    ("VENDOR:SUSPEND", "VENDOR", "SUSPEND", "Suspend vendor accounts"),
    # Content permissions
    ("CONTENT:CREATE", "CONTENT", "CREATE", "Create marketing content"),
    ("CONTENT:READ", "CONTENT", "READ", "View content"),
    ("CONTENT:UPDATE", "CONTENT", "UPDATE", "Edit content"),
    ("CONTENT:DELETE", "CONTENT", "DELETE", "Remove content"),
    ("CONTENT:PUBLISH", "CONTENT", "PUBLISH", "Make content public"),
    ("CONTENT:REJECT", "CONTENT", "REJECT", "Reject submitted content"),
    # Analytics permissions
    ("ANALYTICS:READ", "ANALYTICS", "READ", "View analytics dashboards"),
    ("ANALYTICS:EXPORT", "ANALYTICS", "EXPORT", "Export analytics data"),
    ("REPORT:GENERATE", "REPORT", "GENERATE", "Generate custom reports"),
    # Role permissions
    ("ROLE:CREATE", "ROLE", "CREATE", "Create new roles"),
    ("ROLE:READ", "ROLE", "READ", "View role details"),
    ("ROLE:UPDATE", "ROLE", "UPDATE", "Edit role information"),
    ("ROLE:DELETE", "ROLE", "DELETE", "Delete roles"),
    ("ROLE:GRANT_PERMISSION", "ROLE", "GRANT_PERMISSION", "Grant permissions to roles"),
    (
        "ROLE:REVOKE_PERMISSION",
        "ROLE",
        "REVOKE_PERMISSION",
        "Revoke permissions from roles",
    ),
    # Permission permissions
    ("PERMISSION:CREATE", "PERMISSION", "CREATE", "Create new permissions"),
    ("PERMISSION:READ", "PERMISSION", "READ", "View permission details"),
    ("PERMISSION:UPDATE", "PERMISSION", "UPDATE", "Edit permission information"),
    # Audit permissions
    ("AUDIT:READ", "AUDIT", "READ", "View audit logs"),
]


# Role definitions with permission codes
ROLES_DATA = [
    # Admin roles
    {
        "name": "Platform Administrator",
        "code": "PLATFORM_ADMIN",
        "scope": RoleScope.ADMIN,
        "description": "Full platform management capabilities",
        "permissions": [p[0] for p in PERMISSIONS_DATA],  # All permissions
    },
    {
        "name": "Content Moderator",
        "code": "CONTENT_MODERATOR",
        "scope": RoleScope.ADMIN,
        "description": "Review and approve vendor-submitted content",
        "permissions": [
            "PRODUCT:READ",
            "PRODUCT:APPROVE",
            "CONTENT:READ",
            "CONTENT:PUBLISH",
            "CONTENT:REJECT",
            "VENDOR:READ",
        ],
    },
    {
        "name": "Analytics Viewer",
        "code": "ANALYTICS_VIEWER",
        "scope": RoleScope.ADMIN,
        "description": "Read-only access to platform analytics",
        "permissions": [
            "ANALYTICS:READ",
            "ANALYTICS:EXPORT",
            "REPORT:GENERATE",
            "PRODUCT:READ",
            "ORDER:READ",
            "VENDOR:READ",
        ],
    },
    # Vendor roles
    {
        "name": "Vendor Administrator",
        "code": "VENDOR_ADMIN",
        "scope": RoleScope.VENDOR,
        "description": "Manages vendor account and team",
        "permissions": [
            "VENDOR:UPDATE",
            "USER:INVITE",
            "USER:REMOVE_ROLE",
            "USER:ASSIGN_ROLE",
            "USER:READ",
            "PRODUCT:READ",
            "ORDER:READ",
            "ANALYTICS:READ",
        ],
    },
    {
        "name": "Vendor Product Manager",
        "code": "VENDOR_PRODUCT_MGR",
        "scope": RoleScope.VENDOR,
        "description": "Manages product catalog",
        "permissions": [
            "PRODUCT:CREATE",
            "PRODUCT:READ",
            "PRODUCT:UPDATE",
            "PRODUCT:DELETE",
            "CONTENT:CREATE",
            "CONTENT:READ",
            "CONTENT:UPDATE",
        ],
    },
    {
        "name": "Vendor Order Processor",
        "code": "VENDOR_ORDER_PROCESSOR",
        "scope": RoleScope.VENDOR,
        "description": "Processes and fulfills orders",
        "permissions": [
            "ORDER:READ",
            "ORDER:UPDATE_STATUS",
            "ORDER:SHIP",
            "PRODUCT:READ",
        ],
    },
    {
        "name": "Vendor Content Creator",
        "code": "VENDOR_CONTENT_CREATOR",
        "scope": RoleScope.VENDOR,
        "description": "Creates marketing content",
        "permissions": [
            "CONTENT:CREATE",
            "CONTENT:READ",
            "CONTENT:UPDATE",
            "PRODUCT:READ",
        ],
    },
    {
        "name": "Vendor Viewer",
        "code": "VENDOR_VIEWER",
        "scope": RoleScope.VENDOR,
        "description": "Read-only access to vendor data",
        "permissions": ["PRODUCT:READ", "ORDER:READ", "ANALYTICS:READ", "CONTENT:READ"],
    },
]


async def seed_permissions(session: AsyncSession) -> dict[str, int]:
    """Seed permissions and return mapping of code -> id"""
    print("Seeding permissions...")

    permission_map = {}

    for code, module, action, description in PERMISSIONS_DATA:
        # Check if permission already exists
        result = await session.execute(
            select(Permission).where(Permission.code == code)
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"  ✓ Permission already exists: {code}")
            permission_map[code] = existing.id
        else:
            # Create permission directly
            permission = Permission(
                code=code, module=module, action=action, description=description
            )
            session.add(permission)
            await session.flush()
            await session.refresh(permission)
            permission_map[code] = permission.id
            print(f"  + Created permission: {code}")

    await session.commit()
    print(f"✓ Seeded {len(permission_map)} permissions\n")

    return permission_map


async def seed_roles(session: AsyncSession, permission_map: dict[str, int]) -> None:
    """Seed roles and their permission mappings"""
    print("Seeding roles...")

    for role_data in ROLES_DATA:
        # Extract permissions list
        permission_codes = role_data.pop("permissions")

        # Check if role already exists
        result = await session.execute(
            select(Role).where(Role.code == role_data["code"])
        )
        existing_role = result.scalar_one_or_none()

        if existing_role:
            print(f"  ✓ Role already exists: {role_data['code']}")
            role_id = existing_role.id
        else:
            # Create role directly
            role = Role(**role_data)
            session.add(role)
            await session.flush()
            await session.refresh(role)
            role_id = role.id
            print(f"  + Created role: {role_data['code']}")

        # Grant permissions to role
        for perm_code in permission_codes:
            permission_id = permission_map.get(perm_code)
            if not permission_id:
                print(f"    ⚠ Permission not found: {perm_code}")
                continue

            # Check if permission already granted
            result = await session.execute(
                select(RolePermission).where(
                    RolePermission.role_id == role_id,
                    RolePermission.permission_id == permission_id,
                )
            )
            existing_grant = result.scalar_one_or_none()

            if not existing_grant:
                # Create grant directly
                role_permission = RolePermission(
                    role_id=role_id, permission_id=permission_id
                )
                session.add(role_permission)
                print(f"    + Granted permission: {perm_code}")

        await session.flush()

    await session.commit()
    print(f"✓ Seeded {len(ROLES_DATA)} roles\n")


async def main():
    """Main seed function"""
    print("=" * 60)
    print("RBAC Seed Script (Fixed Version)")
    print("=" * 60)
    print()

    # Create async engine
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        try:
            # Seed permissions
            permission_map = await seed_permissions(session)

            # Seed roles
            await seed_roles(session, permission_map)

            print("=" * 60)
            print("✓ RBAC seed completed successfully!")
            print("=" * 60)
            print()
            print("Summary:")
            print(f"  - {len(PERMISSIONS_DATA)} permissions")
            print(f"  - {len(ROLES_DATA)} roles")
            print()
            print("You can now:")
            print(
                "  1. Assign roles to users via API: POST /api/v1/rbac/users/{user_id}/roles"
            )
            print("  2. Check available roles: GET /api/v1/rbac/roles")
            print("  3. Check available permissions: GET /api/v1/rbac/permissions")

        except Exception as e:
            print(f"\n✗ Error during seeding: {e}")
            import traceback

            traceback.print_exc()
            await session.rollback()
            raise
        finally:
            await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
