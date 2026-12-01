import asyncio
import os
import sys
from pathlib import Path

# Setup Python Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core.db import AsyncSessionLocal
from app.rbac.models import Role, Permission, RolePermission, UserRole
from app.users.models import User
from app.profiles.models import (
    AdminProfile,
    VendorProfile,
    EmployeeProfile,
    UserProfile,
)
from app.rbac.enums import RoleScope
from app.users.enums import UserType
from sqlalchemy import select, and_

async def fix_vendor_admin_permissions():
    async with AsyncSessionLocal() as db:
        # 1. Ensure VENDOR_ADMIN role exists
        result = await db.execute(select(Role).where(Role.code == "VENDOR_ADMIN"))
        role = result.scalar_one_or_none()
        
        if not role:
            print("Creating VENDOR_ADMIN role...")
            role = Role(
                name="Vendor Admin",
                code="VENDOR_ADMIN",
                scope=RoleScope.VENDOR,
                description="Default role for vendor store administrators"
            )
            db.add(role)
            await db.flush()
        else:
            print(f"Role VENDOR_ADMIN exists (ID: {role.id})")

        # 2. Add EMPLOYEE_MANAGE and EMPLOYEE_VIEW permissions to this role
        perm_codes = {
            "EMPLOYEE_MANAGE": {
                "module": "EMPLOYEE",
                "action": "MANAGE",
                "description": "Manage vendor employees"
            },
            "EMPLOYEE_VIEW": {
                "module": "EMPLOYEE",
                "action": "VIEW",
                "description": "View vendor employees"
            }
        }
        
        for code, info in perm_codes.items():
            # Check if permission exists, if not create it
            p_result = await db.execute(select(Permission).where(Permission.code == code))
            perm = p_result.scalar_one_or_none()
            if not perm:
                print(f"Creating Permission {code}...")
                perm = Permission(
                    code=code,
                    module=info["module"],
                    action=info["action"],
                    description=info["description"]
                )
                db.add(perm)
                await db.flush()
            else:
                print(f"Permission {code} exists (ID: {perm.id})")
                
            # Check if link to role exists, if not grant it
            rp_result = await db.execute(
                select(RolePermission).where(
                    and_(RolePermission.role_id == role.id, RolePermission.permission_id == perm.id)
                )
            )
            if not rp_result.scalar_one_or_none():
                print(f"Granting {code} to VENDOR_ADMIN...")
                db.add(RolePermission(role_id=role.id, permission_id=perm.id))
        
        await db.flush()

        # 3. Assign role to ALL VENDOR_ADMIN users (including 8 and 10)
        u_result = await db.execute(select(User).where(User.user_type == UserType.VENDOR_ADMIN))
        vendor_admins = u_result.scalars().all()
        print(f"Found {len(vendor_admins)} Vendor Admin users in DB.")
        
        for user in vendor_admins:
            # Check if already assigned
            ur_result = await db.execute(
                select(UserRole).where(
                    and_(UserRole.user_id == user.id, UserRole.role_id == role.id)
                )
            )
            if not ur_result.scalar_one_or_none():
                print(f"Assigning VENDOR_ADMIN role to user {user.id} ({user.email})...")
                db.add(UserRole(user_id=user.id, role_id=role.id))
                # Increment permissions version to force refresh if they are logging in fresh
                user.permissions_version += 1
            else:
                print(f"User {user.id} ({user.email}) already has VENDOR_ADMIN role")

        await db.commit()
        print("✅ Permissions fix complete.")

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(fix_vendor_admin_permissions())
