"""
Seed CMS RBAC Permissions - Simplified Version
Run: python scripts/seed_cms_rbac_simple.py
"""

import sys
import asyncio
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import AsyncSessionLocal
from app.rbac.models import Permission, Role, RolePermission


async def seed_cms_permissions(db: AsyncSession):
    """Seed CMS permissions into database"""

    cms_permissions = [
        # Content Management
        {
            "code": "CONTENT_CREATE",
            "module": "cms",
            "action": "create",
            "description": "Create content drafts",
        },
        {
            "code": "CONTENT_VIEW_DRAFT",
            "module": "cms",
            "action": "view_draft",
            "description": "View draft content (admin only)",
        },
        {
            "code": "CONTENT_UPDATE",
            "module": "cms",
            "action": "update",
            "description": "Update content drafts",
        },
        {
            "code": "CONTENT_REVIEW",
            "module": "cms",
            "action": "review",
            "description": "Review and approve/reject content",
        },
        {
            "code": "CONTENT_PUBLISH",
            "module": "cms",
            "action": "publish",
            "description": "Publish and unpublish content",
        },
        {
            "code": "CONTENT_ARCHIVE",
            "module": "cms",
            "action": "archive",
            "description": "Archive content",
        },
        {
            "code": "CONTENT_ROLLBACK",
            "module": "cms",
            "action": "rollback",
            "description": "Rollback content to previous version",
        },
        # Media Management
        {
            "code": "MEDIA_UPLOAD",
            "module": "cms",
            "action": "upload_media",
            "description": "Upload media files",
        },
        {
            "code": "MEDIA_VIEW",
            "module": "cms",
            "action": "view_media",
            "description": "View media library",
        },
        {
            "code": "MEDIA_DELETE",
            "module": "cms",
            "action": "delete_media",
            "description": "Delete media files",
        },
        # Lead Management
        {
            "code": "LEAD_VIEW",
            "module": "cms",
            "action": "view_leads",
            "description": "View leads",
        },
        {
            "code": "LEAD_ASSIGN",
            "module": "cms",
            "action": "assign_leads",
            "description": "Assign leads to users",
        },
        {
            "code": "LEAD_RESPOND",
            "module": "cms",
            "action": "respond_leads",
            "description": "Respond to leads",
        },
        {
            "code": "LEAD_UPDATE_STATUS",
            "module": "cms",
            "action": "update_lead_status",
            "description": "Update lead status",
        },
        # Enquiry Management
        {
            "code": "ENQUIRY_VIEW",
            "module": "cms",
            "action": "view_enquiries",
            "description": "View enquiries",
        },
        {
            "code": "ENQUIRY_ASSIGN",
            "module": "cms",
            "action": "assign_enquiries",
            "description": "Assign enquiries to users",
        },
        {
            "code": "ENQUIRY_RESPOND",
            "module": "cms",
            "action": "respond_enquiries",
            "description": "Respond to enquiries",
        },
        {
            "code": "ENQUIRY_UPDATE_STATUS",
            "module": "cms",
            "action": "update_enquiry_status",
            "description": "Update enquiry status",
        },
    ]

    created_permissions = []

    for perm_data in cms_permissions:
        # Check if permission already exists
        result = await db.execute(
            select(Permission).filter(Permission.code == perm_data["code"])
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"✓ Permission already exists: {perm_data['code']}")
            created_permissions.append(existing)
        else:
            permission = Permission(**perm_data)
            db.add(permission)
            await db.flush()
            created_permissions.append(permission)
            print(f"✓ Created permission: {perm_data['code']}")

    await db.commit()
    return created_permissions


async def assign_cms_permissions_to_admin(db: AsyncSession):
    """Assign all CMS permissions to ADMIN role"""

    # Get ADMIN role
    result = await db.execute(select(Role).filter(Role.code == "ADMIN"))
    admin_role = result.scalar_one_or_none()
    
    if not admin_role:
        print("⚠ ADMIN role not found. Please create it first.")
        return

    # Get all CMS permissions
    result = await db.execute(select(Permission).filter(Permission.module == "cms"))
    cms_permissions = result.scalars().all()

    for permission in cms_permissions:
        # Check if already assigned
        result = await db.execute(
            select(RolePermission).filter(
                RolePermission.role_id == admin_role.id,
                RolePermission.permission_id == permission.id,
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            continue

        role_perm = RolePermission(role_id=admin_role.id, permission_id=permission.id)
        db.add(role_perm)
        print(f"✓ Assigned {permission.code} to ADMIN")

    await db.commit()
    print(f"\n✓ All CMS permissions assigned to ADMIN role")


async def main():
    """Main seeding function"""
    print("=" * 60)
    print("Seeding CMS RBAC Permissions (Simplified)")
    print("=" * 60)

    async with AsyncSessionLocal() as db:
        try:
            # Seed permissions
            print("\n1. Creating CMS Permissions...")
            permissions = await seed_cms_permissions(db)

            # Assign to ADMIN role
            print("\n2. Assigning Permissions to ADMIN Role...")
            await assign_cms_permissions_to_admin(db)

            print("\n" + "=" * 60)
            print("✓ CMS RBAC seeding completed successfully!")
            print("=" * 60)
            print("\nNote: All CMS permissions have been assigned to the ADMIN role.")
            print("You can manually create and assign permissions to other roles")
            print("(CONTENT_EDITOR, CONTENT_REVIEWER, SALES) as needed.")

        except Exception as e:
            print(f"\n✗ Error during seeding: {e}")
            await db.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(main())
