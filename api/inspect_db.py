import asyncio
import os
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import settings

async def check_table():
    engine = create_async_engine(settings.DATABASE_URL)
    async with engine.connect() as conn:
        # Check current version
        result = await conn.execute(text("SELECT version_num FROM alembic_version"))
        version = result.scalar()
        print(f"Current migration version: {version}")
        
        # Check columns
        def get_cols(connection):
            inspector = inspect(connection)
            return inspector.get_columns("case_studies")
            
        columns = await conn.run_sync(get_cols)
        print("Columns in 'case_studies' table:")
        for col in columns:
            print(f"- {col['name']} ({col['type']})")

if __name__ == "__main__":
    try:
        asyncio.run(check_table())
    except Exception as e:
        print(f"Error: {e}")
