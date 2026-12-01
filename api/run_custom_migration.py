import sys
import os
from alembic.config import Config
from alembic import command

# Add current directory to path so alembic can find 'app'
sys.path.append(os.getcwd())

try:
    alembic_cfg = Config("alembic.ini")
    command.revision(alembic_cfg, message="add_product_requests", autogenerate=True)
    print("Migration created successfully.")
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
