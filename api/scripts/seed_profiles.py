"""
Seed script to create sample profiles for each user type.

This script creates test users and their corresponding profiles
to demonstrate the profile system.
"""

import asyncio
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.core.db import AsyncSessionLocal, engine, Base
from app.users.models import User
from app.users.enums import UserType, UserStatus
from app.profiles.models import (
    AdminProfile,
    VendorProfile,
    EmployeeProfile,
    UserProfile,
)
from app.core.security import get_password_hash
from datetime import date

# Vendor model imports for profile link resolution
from app.vendors.models import Vendor, VendorStatus, SubscriptionTier
from app.products.utils import slugify


async def create_sample_users_and_profiles(db: AsyncSession):
    """Create sample users and profiles for testing"""

    print("🌱 Creating sample users and profiles...")

    # 1. Create SUPER_ADMIN user and profile
    print("\n1️⃣  Creating SUPER_ADMIN...")
    result = await db.execute(
        select(User).where(User.email == "superadmin@biggift.com")
    )
    if not result.scalar_one_or_none():
        super_admin = User(
            email="superadmin@biggift.com",
            password_hash=get_password_hash("admin123"),
            user_type=UserType.SUPER_ADMIN,
            status=UserStatus.ACTIVE,
            is_superuser=True,
        )
        db.add(super_admin)
        await db.flush()

        super_admin_profile = AdminProfile(
            user_id=super_admin.id,
            display_name="Super Administrator",
            title="Chief Technology Officer",
            department="Engineering",
            admin_settings={"theme": "dark", "notifications": True},
        )
        db.add(super_admin_profile)
        print(f"   ✅ Created SUPER_ADMIN: {super_admin.email}")
    else:
        print("   ⚠️  SUPER_ADMIN already exists")

    # 2. Create ADMIN user and profile
    print("\n2️⃣  Creating ADMIN...")
    result = await db.execute(select(User).where(User.email == "admin@biggift.com"))
    if not result.scalar_one_or_none():
        admin = User(
            email="admin@biggift.com",
            password_hash=get_password_hash("admin123"),
            user_type=UserType.ADMIN,
            status=UserStatus.ACTIVE,
            is_superuser=False,
        )
        db.add(admin)
        await db.flush()

        admin_profile = AdminProfile(
            user_id=admin.id,
            display_name="Platform Administrator",
            title="Operations Manager",
            department="Operations",
            managed_organization_id=1,  # Example org ID
            admin_settings={"theme": "light", "notifications": True},
        )
        db.add(admin_profile)
        print(f"   ✅ Created ADMIN: {admin.email}")
    else:
        print("   ⚠️  ADMIN already exists")

    # 3. Create VENDOR_ADMIN user and profile
    print("\n3️⃣  Creating VENDOR_ADMIN...")
    result = await db.execute(select(User).where(User.email == "vendor@acmegifts.com"))
    if not result.scalar_one_or_none():
        vendor_admin = User(
            email="vendor@acmegifts.com",
            password_hash=get_password_hash("vendor123"),
            user_type=UserType.VENDOR_ADMIN,
            status=UserStatus.ACTIVE,
            is_superuser=False,
        )
        db.add(vendor_admin)
        await db.flush()

        # 3a. Ensure Vendor exists

        company_name = "Acme Gifts Corporation"
        result = await db.execute(select(Vendor).where(Vendor.company_name == company_name))
        vendor = result.scalar_one_or_none()

        if not vendor:
            vendor = Vendor(
                company_name=company_name,
                slug=slugify(company_name),
                status=VendorStatus.ACTIVE,
                subscription_tier=SubscriptionTier.GOLD,
                business_registration_number="BRN-2024-001",
                tax_id="TAX-ACME-001",
                business_address="123 Gift Street, Commerce City, CC 12345",
                company_logo_url="https://example.com/logos/acme.png",
                extra_data={
                    "payment_terms": {"net_days": 30, "discount_percent": 2},
                    "bank_details": {"account": "****1234", "bank": "Commerce Bank"},
                },
                approved_at=func.now(),
            )
            db.add(vendor)
            await db.flush()
            print(f"   ✅ Created Vendor: {vendor.company_name}")
        else:
            print(f"   ⚠️  Vendor already exists: {vendor.company_name}")

        vendor_profile = VendorProfile(
            user_id=vendor_admin.id,
            vendor_id=vendor.id,
            display_name="Acme Admin",
            title="Account Manager",
            department="Sales",
            is_verified=True,
            verified_at=func.now(),
        )
        db.add(vendor_profile)
        print(f"   ✅ Created VENDOR_ADMIN Profile: {vendor_admin.email}")
    else:
        # Fetch existing vendor for employee link
        result = await db.execute(
            select(User).where(User.email == "vendor@acmegifts.com")
        )
        vendor_admin = result.scalar_one()
        print("   ⚠️  VENDOR_ADMIN already exists")

    # Need to fetch the profile to get ID for employee
    vendor_profile = None
    if vendor_admin:
        result = await db.execute(
            select(VendorProfile).where(VendorProfile.user_id == vendor_admin.id)
        )
        vendor_profile = result.scalar_one_or_none()

    # 4. Create VENDOR_EMPLOYEE user and profile
    if vendor_profile:
        print("\n4️⃣  Creating VENDOR_EMPLOYEE...")
        result = await db.execute(
            select(User).where(User.email == "john.doe@acmegifts.com")
        )
        if not result.scalar_one_or_none():
            vendor_employee = User(
                email="john.doe@acmegifts.com",
                password_hash=get_password_hash("employee123"),
                user_type=UserType.VENDOR_EMPLOYEE,
                status=UserStatus.ACTIVE,
                is_superuser=False,
            )
            db.add(vendor_employee)
            await db.flush()

            employee_profile = EmployeeProfile(
                user_id=vendor_employee.id,
                vendor_id=vendor_profile.vendor_id,  # Link to vendor
                employee_id="EMP-001",
                full_name="John Doe",
                department="Sales",
                job_title="Sales Representative",
                manager_id=vendor_admin.id,  # Reports to vendor admin
                hire_date=date(2024, 1, 15),
                work_location="Main Office",
                wallet_settings={"show_commission": True, "currency": "USD"},
            )
            db.add(employee_profile)
            print(f"   ✅ Created VENDOR_EMPLOYEE: {vendor_employee.email}")
        else:
            print("   ⚠️  VENDOR_EMPLOYEE already exists")
    else:
        print("\n❌ Skipping VENDOR_EMPLOYEE (Vendor profile not found)")

    # 5. Create NORMAL_USER and profile
    print("\n5️⃣  Creating NORMAL_USER...")
    result = await db.execute(select(User).where(User.email == "customer@example.com"))
    if not result.scalar_one_or_none():
        normal_user = User(
            email="customer@example.com",
            password_hash=get_password_hash("user123"),
            user_type=UserType.NORMAL_USER,
            status=UserStatus.ACTIVE,
            is_superuser=False,
        )
        db.add(normal_user)
        await db.flush()

        user_profile = UserProfile(
            user_id=normal_user.id,
            full_name="Jane Smith",
            phone_number="+1-555-0123",
            gift_preferences={
                "occasions": ["Birthday", "Anniversary", "Holiday"],
                "categories": ["Electronics", "Books", "Home Decor"],
            },
            corporate_affiliation="Tech Corp Inc.",
            loyalty_points=150,
        )
        db.add(user_profile)
        print(f"   ✅ Created NORMAL_USER: {normal_user.email}")
    else:
        print("   ⚠️  NORMAL_USER already exists")

    # Commit all changes
    await db.commit()
    print("\n✅ All sample users and profiles created/verified!")

    await assign_default_roles(db)
    await verify_mapping(db)


# Demo accounts need a role: without one every permission-checked admin or
# client-admin action returns 403 (only SUPER_ADMIN bypasses RBAC).
DEFAULT_ROLES = {
    "admin@biggift.com": "PLATFORM_ADMIN",
    "vendor@acmegifts.com": "VENDOR_ADMIN",
}


async def assign_default_roles(db: AsyncSession):
    from app.rbac.models import Role, UserRole

    print("\n🔑 Assigning default roles...")
    for email, code in DEFAULT_ROLES.items():
        user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
        role = (await db.execute(select(Role).where(Role.code == code))).scalar_one_or_none()
        if not user or not role:
            print(f"   ⚠️  Skipping {email} → {code} (user or role missing; run seed_rbac.py first)")
            continue
        exists = (await db.execute(
            select(UserRole).where(UserRole.user_id == user.id, UserRole.role_id == role.id)
        )).scalar_one_or_none()
        if exists:
            print(f"   ⚠️  {email} already has {code}")
            continue
        db.add(UserRole(user_id=user.id, role_id=role.id))
        user.permissions_version = (user.permissions_version or 0) + 1
        print(f"   ✅ {email} → {code}")
    await db.commit()


async def verify_mapping(db: AsyncSession):
    """Verify that each user has exactly one profile"""
    print("\n🔍 Verifying 1-to-1 user-profile mapping...")

    result = await db.execute(select(User))
    users = result.scalars().all()

    for user in users:
        profile_count = 0
        profile_type = None

        # Check which profile exists for this user
        if user.user_type in [UserType.SUPER_ADMIN, UserType.ADMIN]:
            result = await db.execute(
                select(AdminProfile).filter(AdminProfile.user_id == user.id)
            )
            profiles = result.scalars().all()
            profile_count = len(profiles)
            profile_type = "AdminProfile"
        elif user.user_type == UserType.VENDOR_ADMIN:
            result = await db.execute(
                select(VendorProfile).filter(VendorProfile.user_id == user.id)
            )
            profiles = result.scalars().all()
            profile_count = len(profiles)
            profile_type = "VendorProfile"
        elif user.user_type == UserType.VENDOR_EMPLOYEE:
            result = await db.execute(
                select(EmployeeProfile).filter(EmployeeProfile.user_id == user.id)
            )
            profiles = result.scalars().all()
            profile_count = len(profiles)
            profile_type = "EmployeeProfile"
        elif user.user_type == UserType.NORMAL_USER:
            result = await db.execute(
                select(UserProfile).filter(UserProfile.user_id == user.id)
            )
            profiles = result.scalars().all()
            profile_count = len(profiles)
            profile_type = "UserProfile"

        if profile_count == 1:
            print(f"   ✅ {user.email} ({user.user_type.value}) → {profile_type}")
        elif profile_count == 0:
            print(f"   ❌ {user.email} ({user.user_type.value}) → NO PROFILE!")
        else:
            print(f"   ❌ {user.email} ({user.user_type.value}) → MULTIPLE PROFILES!")


async def main():
    """Main function"""
    print("=" * 60)
    print("BigGift Profile Seed Script")
    print("=" * 60)

    # Create tables
    # print("\n📦 Creating database tables...")
    # async with engine.begin() as conn:
    #     await conn.run_sync(Base.metadata.create_all)

    # Create session
    async with AsyncSessionLocal() as db:
        try:
            await create_sample_users_and_profiles(db)

            print("\n" + "=" * 60)
            print("✅ Seed completed successfully!")
            print("=" * 60)
            print("\n📝 Sample Credentials:")
            print("   SUPER_ADMIN:      superadmin@biggift.com / admin123")
            print("   ADMIN:            admin@biggift.com / admin123")
            print("   VENDOR_ADMIN:     vendor@acmegifts.com / vendor123")
            print("   VENDOR_EMPLOYEE:  john.doe@acmegifts.com / employee123")
            print("   NORMAL_USER:      customer@example.com / user123")
            print("=" * 60)

        except Exception as e:
            print(f"\n❌ Error: {str(e)}")
            await db.rollback()
            raise


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
