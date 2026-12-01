"""
Customization RBAC Seed Script

This script populates the database with customization-specific permissions
and assigns them to existing Admin/Vendor roles.

Run with: python scripts/seed_customization_rbac.py
"""

import asyncio
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import AsyncSessionLocal
from sqlalchemy import select

# Import models - AdminProfile must be imported to resolve SQLAlchemy mapper relationships
from app.users.models import User
from app.profiles.models import AdminProfile  # noqa: F401 - needed for mapper resolution
from app.rbac.models import Role, Permission, RolePermission
from app.rbac.enums import RoleScope

# New Permissions
CUSTOMIZATION_PERMISSIONS_DATA = [
    (
        "CUSTOMIZATION:READ",
        "CUSTOMIZATION",
        "READ",
        "View customization details and proofs",
    ),
    (
        "CUSTOMIZATION:UPDATE",
        "CUSTOMIZATION",
        "UPDATE",
        "Update customization internals",
    ),
    (
        "CUSTOMIZATION:APPROVE",
        "CUSTOMIZATION",
        "APPROVE",
        "Approve pending customizations",
    ),
    ("CUSTOMIZATION:REJECT", "CUSTOMIZATION", "REJECT", "Reject customizations"),
    (
        "CUSTOMIZATION:AUDIT_READ",
        "CUSTOMIZATION",
        "AUDIT_READ",
        "View customization audit trails",
    ),
    (
        "CUSTOMIZATION:PROOF_REGENERATE",
        "CUSTOMIZATION",
        "PROOF_REGENERATE",
        "Regenerate visual proofs",
    ),
]

# Role Assignments (Code -> List of Permission Codes)
ROLE_ASSIGNMENTS = {
    "PLATFORM_ADMIN": [
        "CUSTOMIZATION:READ",
        "CUSTOMIZATION:UPDATE",
        "CUSTOMIZATION:APPROVE",
        "CUSTOMIZATION:REJECT",
        "CUSTOMIZATION:AUDIT_READ",
        "CUSTOMIZATION:PROOF_REGENERATE",
    ],
    "VENDOR_ADMIN": [
        "CUSTOMIZATION:READ",
        "CUSTOMIZATION:APPROVE",
        "CUSTOMIZATION:REJECT",
        "CUSTOMIZATION:AUDIT_READ",
    ],
    "VENDOR_ORDER_PROCESSOR": [
        "CUSTOMIZATION:READ",
    ],
    "CONTENT_MODERATOR": [
        "CUSTOMIZATION:READ",
        "CUSTOMIZATION:APPROVE",
        "CUSTOMIZATION:REJECT",
    ],
}


async def seed_customization_permissions(session: AsyncSession) -> dict[str, int]:
    """Seed customization permissions"""
    print("Seeding customization permissions...")
    permission_map = {}

    for code, module, action, description in CUSTOMIZATION_PERMISSIONS_DATA:
        result = await session.execute(
            select(Permission).where(Permission.code == code)
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"  ✓ Permission already exists: {code}")
            permission_map[code] = existing.id
        else:
            permission = Permission(
                code=code, module=module, action=action, description=description
            )
            session.add(permission)
            await session.flush()
            await session.refresh(permission)
            permission_map[code] = permission.id
            print(f"  + Created permission: {code}")

    await session.commit()
    return permission_map


async def assign_permissions_to_roles(
    session: AsyncSession, permission_map: dict
) -> None:
    """Assign permissions to roles"""
    print("Assigning permissions to roles...")

    for role_code, perm_codes in ROLE_ASSIGNMENTS.items():
        # Get role
        result = await session.execute(select(Role).where(Role.code == role_code))
        role = result.scalar_one_or_none()

        if not role:
            print(f"  ⚠ Role not found: {role_code} (Skipping)")
            continue

        print(f"  Processing role: {role_code}")

        for perm_code in perm_codes:
            perm_id = permission_map.get(perm_code)
            if not perm_id:
                print(f"    ⚠ Permission ID not found for: {perm_code}")
                continue

            # Check existence
            result = await session.execute(
                select(RolePermission).where(
                    RolePermission.role_id == role.id,
                    RolePermission.permission_id == perm_id,
                )
            )
            existing = result.scalar_one_or_none()

            if not existing:
                rp = RolePermission(role_id=role.id, permission_id=perm_id)
                session.add(rp)
                print(f"    + Granted: {perm_code}")
            else:
                pass  # Already granted

        await session.flush()

    await session.commit()
    print("✓ Role assignments completed.")


async def main():
    print("=" * 60)
    print("Customization RBAC Seed Script")
    print("=" * 60)

    async with AsyncSessionLocal() as session:
        try:
            perm_map = await seed_customization_permissions(session)
            await assign_permissions_to_roles(session, perm_map)
            print("\n✓ Seed completed successfully!")
        except Exception as e:
            print(f"\n✗ Error: {e}")
            await session.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(main())
