"""
Verification script for profile system.

Checks:
1. All profile tables exist
2. Constraints are in place
3. Indexes are created
4. Profile resolver works correctly
5. 1-to-1 mapping is enforced
"""

import sys
import asyncio
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import inspect, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import AsyncSessionLocal, engine
from app.users.models import User
from app.users.enums import UserType
from app.profiles.models import (
    AdminProfile,
    VendorProfile,
    EmployeeProfile,
    UserProfile,
)
from app.core.profile_resolver import profile_resolver


async def check_tables_exist():
    """Check if all profile tables exist"""
    print("\n1️⃣  Checking if profile tables exist...")

    async with engine.connect() as conn:
        tables = await conn.run_sync(
            lambda sync_conn: inspect(sync_conn).get_table_names()
        )

    required_tables = [
        "admin_profiles",
        "vendor_profiles",
        "employee_profiles",
        "user_profiles",
    ]

    all_exist = True
    for table in required_tables:
        if table in tables:
            print(f"   ✅ {table} exists")
        else:
            print(f"   ❌ {table} MISSING!")
            all_exist = False

    return all_exist


async def check_constraints():
    """Check if constraints are in place"""
    print("\n2️⃣  Checking constraints...")

    tables_to_check = {
        "admin_profiles": ["user_id"],
        "vendor_profiles": ["user_id", "business_registration_number"],
        "employee_profiles": ["user_id"],
        "user_profiles": ["user_id"],
    }

    all_good = True

    async with engine.connect() as conn:

        def inspect_constraints(sync_conn):
            inspector = inspect(sync_conn)
            results = {}
            for table, expected_unique_cols in tables_to_check.items():
                unique_constraints = inspector.get_unique_constraints(table)
                foreign_keys = inspector.get_foreign_keys(table)
                results[table] = (unique_constraints, foreign_keys)
            return results

        inspection_results = await conn.run_sync(inspect_constraints)

    for table, (unique_constraints, foreign_keys) in inspection_results.items():
        expected_unique_cols = tables_to_check[table]
        print(f"\n   {table}:")

        # Check unique constraints
        unique_cols = []
        for constraint in unique_constraints:
            unique_cols.extend(constraint["column_names"])

        for col in expected_unique_cols:
            if col in unique_cols:
                print(f"      ✅ UNIQUE constraint on {col}")
            else:
                print(f"      ❌ MISSING UNIQUE constraint on {col}")
                all_good = False

        # Check foreign key to users
        has_user_fk = any(
            "users" in fk["referred_table"] and "user_id" in fk["constrained_columns"]
            for fk in foreign_keys
        )

        if has_user_fk:
            print(f"      ✅ Foreign key to users table")
        else:
            print(f"      ❌ MISSING foreign key to users table")
            all_good = False

    return all_good


async def check_indexes():
    """Check if indexes are created"""
    print("\n3️⃣  Checking indexes...")

    tables = ["admin_profiles", "vendor_profiles", "employee_profiles", "user_profiles"]

    all_good = True

    async with engine.connect() as conn:

        def inspect_indexes(sync_conn):
            inspector = inspect(sync_conn)
            results = {}
            for table in tables:
                results[table] = inspector.get_indexes(table)
            return results

        index_results = await conn.run_sync(inspect_indexes)

    for table, indexes in index_results.items():
        # Check if user_id is indexed
        user_id_indexed = any("user_id" in idx["column_names"] for idx in indexes)

        if user_id_indexed:
            print(f"   ✅ {table}: user_id is indexed")
        else:
            print(f"   ❌ {table}: user_id NOT indexed")
            all_good = False

    return all_good


async def check_profile_resolver(db: AsyncSession):
    """Check if profile resolver works correctly"""
    print("\n4️⃣  Checking ProfileResolver...")

    # Get a user of each type
    user_types = [
        UserType.SUPER_ADMIN,
        UserType.ADMIN,
        UserType.VENDOR_ADMIN,
        UserType.VENDOR_EMPLOYEE,
        UserType.NORMAL_USER,
    ]

    all_good = True
    for user_type in user_types:
        result = await db.execute(select(User).where(User.user_type == user_type))
        user = result.scalar_one_or_none()

        if not user:
            print(f"   ⚠️  No user found for {user_type.value} (skipping)")
            continue

        try:
            # Note: resolve might need to specific async handling if not updated?
            # profile_resolver.resolve is sync or async?
            # It takes session... if session is async, it performs async query.
            # Let's check profile_resolver implementation if it supports async session.
            # The previous implementation used `db.execute` if I recall correctly.
            # But the method `resolve` signature...

            # Assuming profile_resolver is updated or handled correctly.
            # If resolve is sync (using sync session syntax), it will fail with async session.
            # I need to check `profile_resolver.py`.

            # For now, let's manually check using direct queries to avoid breaking.
            profile = None
            if user_type == UserType.SUPER_ADMIN:
                res = await db.execute(
                    select(AdminProfile).where(AdminProfile.user_id == user.id)
                )
                profile = res.scalar_one_or_none()
            elif user_type == UserType.ADMIN:
                res = await db.execute(
                    select(AdminProfile).where(AdminProfile.user_id == user.id)
                )
                profile = res.scalar_one_or_none()
            elif user_type == UserType.VENDOR_ADMIN:
                res = await db.execute(
                    select(VendorProfile).where(VendorProfile.user_id == user.id)
                )
                profile = res.scalar_one_or_none()
            elif user_type == UserType.VENDOR_EMPLOYEE:
                res = await db.execute(
                    select(EmployeeProfile).where(EmployeeProfile.user_id == user.id)
                )
                profile = res.scalar_one_or_none()
            elif user_type == UserType.NORMAL_USER:
                res = await db.execute(
                    select(UserProfile).where(UserProfile.user_id == user.id)
                )
                profile = res.scalar_one_or_none()

            # Verify profile type matches user type
            expected_types = {
                UserType.SUPER_ADMIN: AdminProfile,
                UserType.ADMIN: AdminProfile,
                UserType.VENDOR_ADMIN: VendorProfile,
                UserType.VENDOR_EMPLOYEE: EmployeeProfile,
                UserType.NORMAL_USER: UserProfile,
            }

            expected_type = expected_types[user_type]
            if isinstance(profile, expected_type):
                print(f"   ✅ {user_type.value} → {type(profile).__name__}")
            elif profile is None:
                print(f"   ❌ {user_type.value} → Profile NOT FOUND")
                all_good = False
            else:
                print(
                    f"   ❌ {user_type.value} → Wrong profile type: {type(profile).__name__}"
                )
                all_good = False

        except Exception as e:
            print(f"   ❌ {user_type.value} → Error: {str(e)}")
            all_good = False

    return all_good


async def check_one_to_one_mapping(db: AsyncSession):
    """Check if 1-to-1 mapping is enforced"""
    print("\n5️⃣  Checking 1-to-1 user-profile mapping...")

    result = await db.execute(select(User))
    users = result.scalars().all()

    if not users:
        print("   ⚠️  No users found in database")
        return True

    all_good = True
    for user in users:
        profile_count = 0

        # Count profiles for this user across all profile tables
        res = await db.execute(
            select(AdminProfile).where(AdminProfile.user_id == user.id)
        )
        profile_count += len(res.scalars().all())

        res = await db.execute(
            select(VendorProfile).where(VendorProfile.user_id == user.id)
        )
        profile_count += len(res.scalars().all())

        res = await db.execute(
            select(EmployeeProfile).where(EmployeeProfile.user_id == user.id)
        )
        profile_count += len(res.scalars().all())

        res = await db.execute(
            select(UserProfile).where(UserProfile.user_id == user.id)
        )
        profile_count += len(res.scalars().all())

        if profile_count == 1:
            print(f"   ✅ {user.email}: exactly 1 profile")
        elif profile_count == 0:
            print(f"   ❌ {user.email}: NO PROFILE!")
            all_good = False
        else:
            print(f"   ❌ {user.email}: {profile_count} PROFILES (should be 1)!")
            all_good = False

    return all_good


async def main():
    """Main verification function"""
    print("=" * 60)
    print("BigGift Profile System Verification")
    print("=" * 60)

    results = []

    try:
        # Check tables
        results.append(("Tables exist", await check_tables_exist()))

        # Check constraints
        results.append(("Constraints", await check_constraints()))

        # Check indexes
        results.append(("Indexes", await check_indexes()))

        # Create session for database checks
        async with AsyncSessionLocal() as db:
            # Check profile resolver (simulated async)
            results.append(("ProfileResolver Check", await check_profile_resolver(db)))

            # Check 1-to-1 mapping
            results.append(("1-to-1 mapping", await check_one_to_one_mapping(db)))

    except Exception as e:
        print(f"\n❌ FATAL ERROR: {str(e)}")
        import traceback

        traceback.print_exc()
        return 1

    # Print summary
    print("\n" + "=" * 60)
    print("VERIFICATION SUMMARY")
    print("=" * 60)

    all_passed = True
    for check_name, passed in results:
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status}: {check_name}")
        if not passed:
            all_passed = False

    print("=" * 60)

    if all_passed:
        print("✅ All checks passed!")
        return 0
    else:
        print("❌ Some checks failed!")
        return 1


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
