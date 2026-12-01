import asyncio
import sys
import os
from sqlalchemy import text, inspect
from sqlalchemy.ext.asyncio import create_async_engine

# Setup path
sys.path.append(os.getcwd())
from app.core.config import settings


async def main():
    print("🔍 Inspecting 'orders' table schema...")
    engine = create_async_engine(settings.DATABASE_URL)

    async with engine.connect() as conn:
        # Use PRAGMA for SQLite
        result = await conn.execute(text("PRAGMA table_info(orders);"))
        columns = result.fetchall()

        found = False
        print("\nColumns found:")
        for col in columns:
            # cid, name, type, notnull, dflt_value, pk
            print(f"- {col[1]} ({col[2]})")
            if col[1] == "razorpay_order_id":
                found = True

        if found:
            print("\n✅ 'razorpay_order_id' EXISTS.")
        else:
            print("\n❌ 'razorpay_order_id' MISSING.")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
