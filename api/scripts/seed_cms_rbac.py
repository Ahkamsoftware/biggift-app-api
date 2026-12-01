"""
Seed CMS RBAC Permissions
Run: python scripts/seed_cms_rbac.py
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
from app.rbac.models import Permission, Role, RolePermission
from app.rbac.enums import RoleScope


CMS_PERMISSIONS = [
    # Content Management
    {"code": "CONTENT_CREATE", "module": "cms", "action": "create", "description": "Create content drafts"},
    {"code": "CONTENT_VIEW_DRAFT", "module": "cms", "action": "view_draft", "description": "View draft content (admin only)"},
    {"code": "CONTENT_UPDATE", "module": "cms", "action": "update", "description": "Update content drafts"},
    {"code": "CONTENT_REVIEW", "module": "cms", "action": "review", "description": "Review and approve/reject content"},
    {"code": "CONTENT_PUBLISH", "module": "cms", "action": "publish", "description": "Publish and unpublish content"},
    {"code": "CONTENT_ARCHIVE", "module": "cms", "action": "archive", "description": "Archive content"},
    {"code": "CONTENT_ROLLBACK", "module": "cms", "action": "rollback", "description": "Rollback content to previous version"},
    # Media Management
    {"code": "MEDIA_UPLOAD", "module": "cms", "action": "upload_media", "description": "Upload media files"},
    {"code": "MEDIA_VIEW", "module": "cms", "action": "view_media", "description": "View media library"},
    {"code": "MEDIA_DELETE", "module": "cms", "action": "delete_media", "description": "Delete media files"},
    # Lead Management
    {"code": "LEAD_VIEW", "module": "cms", "action": "view_leads", "description": "View leads"},
    {"code": "LEAD_ASSIGN", "module": "cms", "action": "assign_leads", "description": "Assign leads to users"},
    {"code": "LEAD_RESPOND", "module": "cms", "action": "respond_leads", "description": "Respond to leads"},
    {"code": "LEAD_UPDATE_STATUS", "module": "cms", "action": "update_lead_status", "description": "Update lead status"},
    # Enquiry Management
    {"code": "ENQUIRY_VIEW", "module": "cms", "action": "view_enquiries", "description": "View enquiries"},
    {"code": "ENQUIRY_ASSIGN", "module": "cms", "action": "assign_enquiries", "description": "Assign enquiries to users"},
    {"code": "ENQUIRY_RESPOND", "module": "cms", "action": "respond_enquiries", "description": "Respond to enquiries"},
    {"code": "ENQUIRY_UPDATE_STATUS", "module": "cms", "action": "update_enquiry_status", "description": "Update enquiry status"},
]

ROLE_PERMISSION_MAP = {
    "PLATFORM_ADMIN": [p["code"] for p in CMS_PERMISSIONS],
    "CONTENT_EDITOR": ["CONTENT_CREATE", "CONTENT_VIEW_DRAFT", "CONTENT_UPDATE", "MEDIA_UPLOAD", "MEDIA_VIEW"],
    "CONTENT_REVIEWER": ["CONTENT_VIEW_DRAFT", "CONTENT_REVIEW", "CONTENT_PUBLISH", "MEDIA_VIEW"],
    "SALES": ["LEAD_VIEW", "LEAD_RESPOND", "LEAD_UPDATE_STATUS", "ENQUIRY_VIEW", "ENQUIRY_RESPOND", "ENQUIRY_UPDATE_STATUS"],
}

EXTRA_ROLES = [
    {"name": "Content Editor", "code": "CONTENT_EDITOR", "description": "Can create and edit content"},
    {"name": "Content Reviewer", "code": "CONTENT_REVIEWER", "description": "Can review and approve content"},
    {"name": "Sales", "code": "SALES", "description": "Can manage leads and enquiries"},
]


async def seed_cms_permissions(session: AsyncSession) -> dict:
    """Seed CMS permissions and return code→Permission map."""
    print("Seeding CMS permissions...")
    perm_map = {}
    for perm_data in CMS_PERMISSIONS:
        result = await session.execute(select(Permission).where(Permission.code == perm_data["code"]))
        existing = result.scalar_one_or_none()
        if existing:
            print(f"  ✓ Already exists: {perm_data['code']}")
            perm_map[perm_data["code"]] = existing
        else:
            perm = Permission(**perm_data)
            session.add(perm)
            await session.flush()
            perm_map[perm_data["code"]] = perm
            print(f"  + Created: {perm_data['code']}")
    await session.commit()
    return perm_map


async def ensure_extra_roles(session: AsyncSession) -> None:
    """Ensure extra CMS roles exist."""
    for role_data in EXTRA_ROLES:
        result = await session.execute(select(Role).where(Role.code == role_data["code"]))
        if not result.scalar_one_or_none():
            role = Role(scope=RoleScope.ADMIN, is_active=True, **role_data)
            session.add(role)
            print(f"  + Created role: {role_data['code']}")
        else:
            print(f"  ✓ Role already exists: {role_data['code']}")
    await session.commit()


async def assign_permissions_to_roles(session: AsyncSession, perm_map: dict) -> None:
    """Assign CMS permissions to roles."""
    print("Assigning permissions to roles...")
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
                print(f"    + Granted {perm_code} → {role_code}")
        await session.flush()
    await session.commit()


async def main():
    print("=" * 60)
    print("Seeding CMS RBAC Permissions")
    print("=" * 60)

    async with AsyncSessionLocal() as session:
        try:
            await ensure_extra_roles(session)
            perm_map = await seed_cms_permissions(session)
            await assign_permissions_to_roles(session, perm_map)
            print("\n✓ CMS RBAC seeding completed successfully!")
        except Exception as e:
            print(f"\n✗ Error: {e}")
            await session.rollback()
            raise


if __name__ == "__main__":
    asyncio.run(main())
