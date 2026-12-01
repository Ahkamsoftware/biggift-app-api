import asyncio
import sys
import os
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

# Setup path
sys.path.append(os.getcwd())
from app.core.config import settings


async def main():
    print("🧹 Cleaning up stuck alembic temp tables...")
    engine = create_async_engine(settings.DATABASE_URL)

    async with engine.begin() as conn:
        # List tables
        result = await conn.execute(
            text(
                "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE '_alembic_tmp_%';"
            )
        )
        tables = result.scalars().all()

        if not tables:
            print("✅ No stuck temp tables found.")

        for table in tables:
            print(f"🗑️ Dropping {table}...")
            await conn.execute(text(f"DROP TABLE {table}"))

    await engine.dispose()
    print("✨ Cleanup complete.")


if __name__ == "__main__":
    asyncio.run(main())
