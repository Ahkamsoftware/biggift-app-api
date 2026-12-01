import asyncio
from sqlalchemy import text
from app.core.db import async_session_factory

async def add_currency_column():
    """
    Directly adds the missing 'currency' columns to 'orders' and 'order_items' tables.
    This is a quick fix to resolve the 'UndefinedColumnError'.
    """
    print("Connecting to database...")
    async with async_session_factory() as session:
        async with session.begin():
            print("Adding 'currency' column to 'orders' table...")
            await session.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'INR' NOT NULL;"))
            
            print("Adding 'currency' column to 'order_items' table...")
            await session.execute(text("ALTER TABLE order_items ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'INR' NOT NULL;"))
            
            print("Success!")

if __name__ == "__main__":
    asyncio.run(add_currency_column())
