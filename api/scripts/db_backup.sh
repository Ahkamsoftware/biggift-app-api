#!/bin/bash
# BigGift Database Backup Script
# Usage: ./db_backup.sh <db_name> <db_user> <backup_dir>

DB_NAME=$1
DB_USER=$2
BACKUP_DIR=$3
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

echo "Starting backup of ${DB_NAME} to ${BACKUP_FILE}..."

# Ensure backup directory exists
mkdir -p "$BACKUP_DIR"

# Perform backup (assumes pg_dump for PostgreSQL)
# For SQLite, it would be 'sqlite3 <db_file> .dump'
pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    echo "Backup successful: ${BACKUP_FILE}"
    
    # Rotation: Keep last 30 days
    find "$BACKUP_DIR" -name "*.sql.gz" -mtime +30 -delete
    echo "Old backups cleaned up."
else
    echo "Backup failed!"
    exit 1
fi
