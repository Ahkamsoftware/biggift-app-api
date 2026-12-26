#!/usr/bin/env bash
# Restore a backup into a throwaway database and check it. Usage:
#   restore-test.sh <file.sql.gz[.age]> [age-identity-file]
#   PG_EXEC  as in backup.sh
set -euo pipefail
file="${1:?usage: restore-test.sh <backup> [age-identity-file]}"
[[ "$file" = /* ]] || file="$PWD/$file"
key="${2:-}"; [[ -z "$key" || "$key" = /* ]] || key="$PWD/$key"
cd "$(dirname "$0")/.."
PGUSER="${PGUSER:-biggift}"
PG_EXEC="${PG_EXEC-docker compose -f docker-compose.prod.yml exec -T postgres}"
db="restore_test_$$"

decrypt() {
    case "$file" in
        *.age) age -d -i "${key:?identity file required}" "$file" ;;
        *) cat "$file" ;;
    esac
}
q() { $PG_EXEC psql -U "$PGUSER" -d "$db" -tA -c "$1"; }
cleanup() { $PG_EXEC dropdb -U "$PGUSER" --if-exists "$db" >/dev/null 2>&1 || true; }
trap 'rc=$?; cleanup; [[ $rc -eq 0 ]] || echo "FAIL: restore test" >&2; exit $rc' EXIT

$PG_EXEC createdb -U "$PGUSER" "$db"
decrypt | gunzip | $PG_EXEC psql -U "$PGUSER" -d "$db" -q -v ON_ERROR_STOP=1 >/dev/null
tables=$(q "select count(*) from information_schema.tables where table_schema='public'")
users=$(q "select count(*) from users")
revision=$(q "select string_agg(version_num, ',') from alembic_version")
[[ "$tables" -gt 20 && "$users" -gt 0 && -n "$revision" ]] || exit 1
echo "PASS: $tables tables, $users users, revision $revision"
