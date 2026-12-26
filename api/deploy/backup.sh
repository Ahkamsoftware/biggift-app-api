#!/usr/bin/env bash
# Encrypted PostgreSQL backup. Usage: backup.sh [--local-only]
#   BACKUP_AGE_RECIPIENT  age public key (required; the private key stays off this server)
#   BACKUP_REMOTE         rclone destination, e.g. s3:my-bucket/db (required unless --local-only)
#   BACKUP_DIR            default ./backups      BACKUP_RETAIN_DAYS  default 7
#   PG_EXEC               how to reach pg_dump; set to "" to use a local client and PG* variables
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."

envval() { grep -m1 "^${1}=" .env 2>/dev/null | cut -d= -f2- || echo ""; }

BACKUP_AGE_RECIPIENT="${BACKUP_AGE_RECIPIENT:-$(envval BACKUP_AGE_RECIPIENT)}"
BACKUP_REMOTE="${BACKUP_REMOTE:-$(envval BACKUP_REMOTE)}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
BACKUP_RETAIN_DAYS="${BACKUP_RETAIN_DAYS:-7}"
PGUSER="${PGUSER:-$(envval POSTGRES_USER)}"; export PGUSER="${PGUSER:-biggift}"
PGDATABASE="${PGDATABASE:-$(envval POSTGRES_DB)}"; export PGDATABASE="${PGDATABASE:-biggift_db}"
PG_EXEC="${PG_EXEC-docker compose -f docker-compose.prod.yml exec -T postgres}"

[[ -n "$BACKUP_AGE_RECIPIENT" ]] || { echo "BACKUP_AGE_RECIPIENT is not set" >&2; exit 1; }
if [[ "${1:-}" != "--local-only" && -z "$BACKUP_REMOTE" ]]; then
    echo "BACKUP_REMOTE is not set (use --local-only for a local snapshot)" >&2; exit 1
fi

mkdir -p "$BACKUP_DIR"
file="$BACKUP_DIR/${PGDATABASE}_$(date -u +%Y%m%dT%H%M%SZ).sql.gz.age"
trap 'rm -f "$file.part"' EXIT
$PG_EXEC pg_dump -U "$PGUSER" --no-owner --no-privileges "$PGDATABASE" \
    | gzip | age -r "$BACKUP_AGE_RECIPIENT" > "$file.part"
mv "$file.part" "$file"
echo "Backup written: $file"

if [[ "${1:-}" != "--local-only" ]]; then
    rclone copy "$file" "$BACKUP_REMOTE"
    echo "Copied off-site: $BACKUP_REMOTE"
fi
find "$BACKUP_DIR" -name '*.sql.gz.age' -mtime +"$BACKUP_RETAIN_DAYS" -delete
