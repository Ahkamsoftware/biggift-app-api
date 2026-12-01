import asyncio
import sys
import os
from sqlalchemy import text
from app.core.db import AsyncSessionLocal

# Setup path to import app
sys.path.append(os.getcwd())

async def apply_fix():
    print("--- Applying Database Fix for Global Enquiries ---")
    
    async with AsyncSessionLocal() as db:
        # PostgreSQL command to remove NOT NULL constraint
        print("Executing: ALTER TABLE enquiries ALTER COLUMN vendor_id DROP NOT NULL;")
        try:
            await db.execute(text("ALTER TABLE enquiries ALTER COLUMN vendor_id DROP NOT NULL;"))
            await db.commit()
            print("Successfully updated database: vendor_id is now nullable.")
        except Exception as e:
            print(f"Error applying fix: {str(e)}")
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(apply_fix())
