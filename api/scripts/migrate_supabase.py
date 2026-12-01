import subprocess
import os
import sys

# Add the project root to sys.path to allow importing 'app'
sys.path.insert(0, os.getcwd())

from app.core.config import settings

def run_migrations():
    """
    Runs alembic migrations against the configured DATABASE_URL.
    """
    print(f"🚀 Initializing migration to: {settings.DATABASE_URL.split('@')[-1]}")
    
    try:
        # Run alembic upgrade head - showing real-time output
        print("🛠️ Running alembic upgrade head...")
        subprocess.run(
            ["alembic", "upgrade", "head"],
            text=True,
            check=True
        )
        print("✅ Migrations completed successfully!")
    except subprocess.CalledProcessError as e:
        print("❌ Migration failed!")
        print(e.stderr)
        exit(1)
    except Exception as e:
        print(f"❌ An error occurred: {e}")
        exit(1)

if __name__ == "__main__":
    run_migrations()
