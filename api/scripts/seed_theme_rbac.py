"""
Theme RBAC Permissions Seed Script
Seeds theme-related permissions into the database.
Run: python scripts/seed_theme_rbac.py
"""

import asyncio
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import AsyncSessionLocal
from sqlalchemy import select
from app.users.models import User  # noqa: F401 - needed for mapper resolution
from app.profiles.models import AdminProfile  # noqa: F401 - needed for mapper resolution
from app.rbac.models import Permission, RolePermission, Role


THEME_PERMISSIONS = [
    # Theme CRUD
    {"code": "theme.create", "module": "theme", "action": "create", "description": "Create new themes"},
    {"code": "theme.view", "module": "theme", "action": "view", "description": "View themes"},
    {"code": "theme.edit", "module": "theme", "action": "edit", "description": "Edit existing themes"},
    {"code": "theme.delete", "module": "theme", "action": "delete", "description": "Delete (archive) themes"},
    # Theme Publishing
    {"code": "theme.publish", "module": "theme", "action": "publish", "description": "Publish themes to catalog"},
    {"code": "theme.unpublish", "module": "theme", "action": "unpublish", "description": "Unpublish themes from catalog"},
    {"code": "theme.review", "module": "theme", "action": "review", "description": "Review and approve themes"},
    # Vendor Theme Permissions
    {"code": "vendor.theme.create", "module": "vendor_theme", "action": "create", "description": "Create vendor-specific themes"},
    {"code": "vendor.theme.edit", "module": "vendor_theme", "action": "edit", "description": "Edit vendor-specific themes"},
    {"code": "vendor.theme.publish", "module": "vendor_theme", "action": "publish", "description": "Publish vendor themes"},
    # Kit Permissions
    {"code": "kit.view", "module": "kit", "action": "view", "description": "View kit details"},
    {"code": "kit.manage", "module": "kit", "action": "manage", "description": "Manage kit customizations"},
]

ROLE_PERMISSION_MAP = {
    "PLATFORM_ADMIN": [p["code"] for p in THEME_PERMISSIONS],
    "VENDOR_ADMIN": ["theme.view", "vendor.theme.create", "vendor.theme.edit", "vendor.theme.publish", "kit.view", "kit.manage"],
    "VENDOR_PRODUCT_MGR": ["theme.view", "kit.view"],
    "VENDOR_VIEWER": ["theme.view", "kit.view"],
}


async def seed_theme_permissions(session: AsyncSession) -> dict:
    """Seed theme permissions and return code→Permission map."""
    print("🎨 Seeding Theme Permissions...")
    perm_map = {}
    for perm_data in THEME_PERMISSIONS:
        result = await session.execute(select(Permission).where(Permission.code == perm_data["code"]))
        existing = result.scalar_one_or_none()
        if existing:
            print(f"  ⏭️  Already exists: {perm_data['code']}")
            perm_map[perm_data["code"]] = existing
        else:
            perm = Permission(**perm_data)
            session.add(perm)
            await session.flush()
            perm_map[perm_data["code"]] = perm
            print(f"  ✅ Created: {perm_data['code']}")
    await session.commit()
    return perm_map


async def assign_permissions_to_roles(session: AsyncSession, perm_map: dict) -> None:
    """Assign theme permissions to roles."""
    print("\n🔐 Assigning Theme Permissions to Roles...")
    for role_code, perm_codes in ROLE_PERMISSION_MAP.items():
        result = await session.execute(select(Role).where(Role.code == role_code))
        role = result.scalar_one_or_none()
        if not role:
            print(f"  ⚠ Role not found: {role_code}")
            continue
        for perm_code in perm_codes:
            perm = perm_map.get(perm_code)
            if not perm:
                continue
            result = await session.execute(
                select(RolePermission).where(
                    RolePermission.role_id == role.id,
                    RolePermission.permission_id == perm.id,
                )
            )
            if not result.scalar_one_or_none():
                session.add(RolePermission(role_id=role.id, permission_id=perm.id))
                print(f"  ✅ Assigned {perm_code} → {role_code}")
        await session.flush()
    await session.commit()


async def main():
    print("=" * 60)
    print("Theme RBAC Seed Script")
    print("=" * 60)

    async with AsyncSessionLocal() as session:
        try:
            perm_map = await seed_theme_permissions(session)
            await assign_permissions_to_roles(session, perm_map)
            print("\n✅ Theme permissions seeded successfully!")
        except Exception as e:
            print(f"\n❌ Error: {e}")
            await session.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(main())
