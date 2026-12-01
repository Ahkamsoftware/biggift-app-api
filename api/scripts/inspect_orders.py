import sys
import os
from sqlalchemy import text, inspect

sys.path.append(os.getcwd())
from app.core.db import sync_engine


def main():
    inspector = inspect(sync_engine)
    columns = inspector.get_columns("orders")
    print("Existing Link Columns in 'orders':")
    for c in columns:
        print(f" - {c['name']} ({c['type']})")


if __name__ == "__main__":
    main()
