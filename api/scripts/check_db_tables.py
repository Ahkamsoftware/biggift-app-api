import asyncio
import os
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from app.core.config import settings

async def check_tables():
    # Use the same logic as alembic/env.py to get the URL
    database_url = os.getenv('DB_DATABASE_URL', settings.DATABASE_URL)
    database_url = database_url.split('?')[0]
    
    print(f"Connecting to: {database_url}")
    engine = create_async_engine(database_url)
    
    async with engine.connect() as conn:
        result = await conn.execute(text("SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public';"))
        tables = [row[0] for row in result]
        print(f"Tables found: {tables}")
        
        if 'users' in tables:
            print("SUCCESS: 'users' table exists.")
        else:
            print("FAILURE: 'users' table does NOT exist.")
            
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(check_tables())
