import asyncio
import sys
import os

# Add project root to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.db import AsyncSessionLocal
from app.users.service import UserService
from app.rbac.models import Role, UserRole
from app.users.models import User
from app.core.pagination import PaginatedParams
from sqlalchemy import select


async def debug_role_filter():
    async with AsyncSessionLocal() as db:
        print("=" * 60)
        print("DEBUG: Checking Role Filtering")

        # 1. Get Content Moderator Role
        role_result = await db.execute(
            select(Role).where(Role.code == "CONTENT_MODERATOR")
        )
        role = role_result.scalar_one_or_none()

        if not role:
            print("ERROR: Role 'CONTENT_MODERATOR' not found!")
            return

        print(f"Role Found: {role.name} (ID: {role.id})")

        # 2. Check manual count in UserRole
        ur_result = await db.execute(
            select(UserRole).where(UserRole.role_id == role.id)
        )
        assignments = ur_result.scalars().all()
        print(
            f"Direct UserRole Check: Found {len(assignments)} assignments for Role ID {role.id}"
        )
        for ur in assignments:
            print(f"  - User ID: {ur.user_id}, Active: {ur.is_active}")

        # 3. Test UserService.list_users
        print("\nTesting UserService.list_users...")
        params = PaginatedParams(page=1, page_size=10)

        # Try with role_id
        result = await UserService.list_users(db, params, role_id=role.id)

        print("\nService Result:")
        print(f"  Total Data: {len(result['data'])}")
        for user in result["data"]:
            print(f"  - Found User: {user.email} (ID: {user.id})")
            # Check loaded roles
            # if user.roles:
            #     print(f"    Roles: {[r.name for r in user.roles]}")
            # else:
            #     print("    Roles: <Empty lists>")

        if not result["data"]:
            print("\nFAILURE: UserService returned no users for this role.")
        else:
            print("\nSUCCESS: UserService returned users.")

        print("=" * 60)


if __name__ == "__main__":
    asyncio.run(debug_role_filter())
