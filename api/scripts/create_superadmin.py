import asyncio
import os
import sys
import traceback
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select, delete
from dotenv import load_dotenv

from app.core.config import settings
from app.users.models import User
from app.users.enums import UserType, UserStatus
from app.profiles.models import AdminProfile
from app.core.security import get_password_hash

# Load environment variables
load_dotenv()


async def create_superadmin():
    print("=" * 60)
    print("Create Super Admin Script")
    print("=" * 60)

    email = os.getenv("SUPERADMIN_EMAIL")
    password = os.getenv("SUPERADMIN_PASSWORD")

    if not email or not password:
        print(
            "\n✗ Error: SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD must be set in environment variables (or .env file)."
        )
        return

    # Create async engine
    # Use database URL from settings and include connect_args for SQLite
    is_sqlite = "sqlite" in settings.DATABASE_URL
    connect_args = {"check_same_thread": False, "timeout": 30} if is_sqlite else {}

    engine = create_async_engine(
        settings.DATABASE_URL, echo=False, connect_args=connect_args
    )
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        try:
            # 1. Remove existing user if exists (CRITICAL: Profile will cascade delete)
            print(f"Checking for existing user with email: {email}")
            result = await session.execute(select(User).where(User.email == email))
            existing_user = result.scalar_one_or_none()

            if existing_user:
                print(
                    f"Removing existing user (ID: {existing_user.id}) to ensure clean state..."
                )
                await session.delete(existing_user)
                await session.flush()
                print("✓ Existing user removed.")

            # 2. Create new user
            print(f"\nCreating new Super Admin: {email}")
            password_hash = get_password_hash(password)

            new_user = User(
                email=email,
                password_hash=password_hash,
                user_type=UserType.SUPER_ADMIN,
                status=UserStatus.ACTIVE,
                is_superuser=True,
                permissions_version=1,
                is_totp_enabled=False,
            )

            session.add(new_user)
            await session.flush()  # Get new_user.id

            # 3. Create Admin Profile
            print(f"Creating Admin Profile for user ID: {new_user.id}")

            admin_profile = AdminProfile(
                user_id=new_user.id,
                display_name="Super Admin",
                title="System Administrator",
                department="IT",
            )
            session.add(admin_profile)

            await session.commit()
            print(f"✓ Super Admin and Profile created successfully!")

        except Exception as e:
            print(f"\n✗ Error: {e}")
            traceback.print_exc()
            await session.rollback()
            sys.exit(1)

        finally:
            await engine.dispose()


if __name__ == "__main__":
    asyncio.run(create_superadmin())
