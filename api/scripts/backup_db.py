import os
import subprocess
import datetime
import logging
from app.core.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def perform_backup():
    """Perform a database backup based on the configured DATABASE_URL."""
    db_url = settings.DATABASE_URL
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_dir = "backups"

    if not os.path.exists(backup_dir):
        os.makedirs(backup_dir)

    if "sqlite" in db_url:
        db_file = db_url.split(":///")[-1]
        backup_file = f"{backup_dir}/sqlite_backup_{timestamp}.db"
        logger.info(f"Backing up SQLite DB: {db_file} to {backup_file}")
        # Use sqlite3 to backup to avoid file lock issues
        subprocess.run(["sqlite3", db_file, f".backup '{backup_file}'"], check=True)

    elif "postgresql" in db_url:
        # Simplified example for Postgres
        backup_file = f"{backup_dir}/postgres_backup_{timestamp}.sql.gz"
        logger.info(f"Backing up PostgreSQL DB to {backup_file}")
        # Note: requires PGPASSWORD set in env or .pgpass file
        cmd = f"pg_dump {db_url} | gzip > {backup_file}"
        subprocess.run(cmd, shell=True, check=True)

    logger.info("Backup completed successfully.")


if __name__ == "__main__":
    perform_backup()
