import asyncio
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core.config import settings
from app.users.models import User
from app.profiles.models import AdminProfile


async def verify():
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession)

    async with async_session() as session:
        result = await session.execute(
            select(User).where(User.email == "admin@biggift.com")
        )
        user = result.scalar_one_or_none()

        if not user:
            print("User NOT found")
            return

        print(f"User found: ID={user.id}, Email={user.email}, Type={user.user_type}")

        result = await session.execute(
            select(AdminProfile).where(AdminProfile.user_id == user.id)
        )
        profile = result.scalar_one_or_none()

        if not profile:
            print("AdminProfile NOT found for this user")
        else:
            print(f"AdminProfile found: ID={profile.id}, Name={profile.display_name}")


if __name__ == "__main__":
    asyncio.run(verify())
