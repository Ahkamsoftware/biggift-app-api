import asyncio
import sys
import os

# Add the project root to sys.path to allow importing 'app'
sys.path.insert(0, os.getcwd())

from sqlalchemy import text
from app.core.db import engine, AsyncSessionLocal
from app.core.config import settings

async def test_connection():
    """
    Tests the database connection and prints detailed results.
    """
    database_url = settings.DATABASE_URL.strip()
    
    # Ensure we use the async driver
    if database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql+asyncpg://", 1)

    print(f"🔍 Testing connection to: {database_url.split('@')[-1]}")
    
    try:
        # Create insecure SSL context
        import ssl
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE

        # Test 1: Basic connection
        print("🛠️ Testing with insecure SSL context...")
        from sqlalchemy.ext.asyncio import create_async_engine
        
        test_engine = create_async_engine(
            database_url, 
            connect_args={
                "ssl": ctx,
                "prepared_statement_cache_size": 0,
                "statement_cache_size": 0,
            }
        ) if "postgresql" in database_url else engine
        
        async with test_engine.connect() as conn:
            print("📡 Connection to database engine: SUCCESS")
            result = await conn.execute(text("SELECT version();"))
            row = result.fetchone()
            if row:
                print(f"📦 Database Version: {row[0]}")
            else:
                print("📦 Database Version: Unknown (no row returned)")

        # Test 2: Session and transaction
        async with AsyncSessionLocal() as session:
            print("💉 Database session creation: SUCCESS")
            await session.execute(text("SELECT 1"))
            print("✅ Simple query (SELECT 1): SUCCESS")
            
        print("\n✨ ALL DATABASE TESTS PASSED! ✨")
        
    except Exception as e:
        print("\n❌ DATABASE TEST FAILED!")
        print(f"Type: {type(e).__name__}")
        print(f"Message: {str(e)}")
        
        # Check for common Supabase/Postgres issues
        err_str = str(e).lower()
        if "ssl" in err_str:
            print("💡 Suggestion: This looks like an SSL error. Ensure your connection string or driver allows SSL.")
        elif "timeout" in err_str:
            print("💡 Suggestion: Connection timed out. Check your firewall settings and ensure Supabase allows connections from your current IP.")
        elif "password authentication failed" in err_str:
            print("💡 Suggestion: Check your password in the .env file.")
            
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(test_connection())
