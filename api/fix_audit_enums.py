import asyncio
import sys
import os
from sqlalchemy import text
from app.core.db import AsyncSessionLocal
from app.audit.enums import AuditAction, AuditEntity

# Setup path to import app
sys.path.append(os.getcwd())

async def sync_enums():
    print("--- Synchronizing Audit Enums with PostgreSQL ---")
    
    async with AsyncSessionLocal() as db:
        # 1. Sync AuditEntity
        print("\nChecking AuditEntity enum members...")
        res = await db.execute(text(
            "SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid WHERE pg_type.typname = 'auditentity';"
        ))
        existing_entities = {r[0] for r in res.fetchall()}
        
        for entity in AuditEntity:
            if entity.value not in existing_entities:
                print(f"Adding missing entity: {entity.value}")
                try:
                    # Note: ALTER TYPE ADD VALUE cannot run in a transaction block in some PG versions
                    # We try it here, and if it fails, the user may need to run it via psql
                    await db.execute(text(f"ALTER TYPE auditentity ADD VALUE '{entity.value}';"))
                    await db.commit()
                except Exception as e:
                    print(f"  Could not add {entity.value}: {str(e)}")
                    await db.rollback()
            else:
                print(f"  Entity '{entity.value}' already exists.")

        # 2. Sync AuditAction
        print("\nChecking AuditAction enum members...")
        res = await db.execute(text(
            "SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_type.oid = pg_enum.enumtypid WHERE pg_type.typname = 'auditaction';"
        ))
        existing_actions = {r[0] for r in res.fetchall()}
        
        for action in AuditAction:
            if action.value not in existing_actions:
                print(f"Adding missing action: {action.value}")
                try:
                    await db.execute(text(f"ALTER TYPE auditaction ADD VALUE '{action.value}';"))
                    await db.commit()
                except Exception as e:
                    print(f"  Could not add {action.value}: {str(e)}")
                    await db.rollback()
            else:
                print(f"  Action '{action.value}' already exists.")

    print("\nEnum synchronization complete. Please restart the app if issues persist.")

if __name__ == "__main__":
    asyncio.run(sync_enums())
