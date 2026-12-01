import asyncio
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
from app.rbac.models import Permission


async def test():
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        perm = Permission(
            code="TEST:READ",
            module="TEST",
            action="READ",
            description="Test permission",
        )
        session.add(perm)
        await session.commit()
        print("✓ Permission created successfully")
        print(f"  ID: {perm.id}")
        print(f"  Code: {perm.code}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(test())
