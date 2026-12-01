import asyncio
import sys
import os
from sqlalchemy import text

sys.path.append(os.getcwd())
from app.core.db import engine


async def main():
    print("🔧 Patching orders table schema...")
    async with engine.begin() as conn:
        # Check if columns exist handled by exception? SQLite doesn't support IF NOT EXISTS for columns easily in one go.
        # We'll just try adding them one by one.

        columns = [
            ("courier_name", "VARCHAR(100)"),
            ("tracking_number", "VARCHAR(100)"),
            ("tracking_url", "VARCHAR(500)"),
            ("completed_at", "DATETIME"),
            ("extra_data", "JSON"),
        ]

        for col, dtype in columns:
            try:
                print(f"   Adding {col}...")
                await conn.execute(text(f"ALTER TABLE orders ADD COLUMN {col} {dtype}"))
            except Exception as e:
                print(f"   ⚠️ Could not add {col} (maybe exists?): {e}")

    print("✅ Patching complete.")
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
