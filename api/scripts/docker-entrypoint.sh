#!/bin/sh
# ==============================================================================
# Docker Entrypoint Script
# Works with both Docker Compose (POSTGRES_HOST/REDIS_HOST) and Railway (DATABASE_URL/REDIS_URL)
# ==============================================================================

set -e

echo "Starting Docker entrypoint..."

# Resolve PostgreSQL readiness target
DB_CHECK_URL="${DATABASE_URL:-${DB_DATABASE_URL:-}}"
if [ -n "$DB_CHECK_URL" ]; then
    CLEAN_DB_URL=$(printf '%s' "$DB_CHECK_URL" | sed 's|postgresql+asyncpg://|postgresql://|; s|postgres+asyncpg://|postgresql://|')
    echo "Waiting for PostgreSQL via DATABASE_URL..."
    RETRIES=0
    until pg_isready -d "$CLEAN_DB_URL" > /dev/null 2>&1 || [ "$RETRIES" -ge 30 ]; do
        RETRIES=$((RETRIES + 1))
        echo "PostgreSQL is unavailable ($RETRIES/30) - sleeping"
        sleep 2
    done
else
    echo "Waiting for PostgreSQL at ${POSTGRES_HOST:-postgres}:${POSTGRES_PORT:-5432}..."
    RETRIES=0
    until pg_isready -h "${POSTGRES_HOST:-postgres}" -p "${POSTGRES_PORT:-5432}" -U "${POSTGRES_USER:-postgres}" > /dev/null 2>&1 || [ "$RETRIES" -ge 30 ]; do
        RETRIES=$((RETRIES + 1))
        echo "PostgreSQL is unavailable ($RETRIES/30) - sleeping"
        sleep 2
    done
fi
echo "PostgreSQL check finished!"

# Wait for Redis (supports CELERY_BROKER_URL / REDIS_URL on Railway or REDIS_HOST in Compose)
REDIS_CHECK_URL="${CELERY_BROKER_URL:-${REDIS_URL:-}}"
if [ -n "$REDIS_CHECK_URL" ]; then
    echo "Waiting for Redis via URL..."
    RETRIES=0
    until python3 -c "import os, redis; redis.from_url(os.environ.get('CELERY_BROKER_URL') or os.environ['REDIS_URL'], socket_connect_timeout=2).ping()" > /dev/null 2>&1 || [ "$RETRIES" -ge 15 ]; do
        RETRIES=$((RETRIES + 1))
        echo "Redis is unavailable ($RETRIES/15) - sleeping"
        sleep 2
    done
else
    echo "Waiting for Redis at ${REDIS_HOST:-redis}:${REDIS_PORT:-6379}..."
    RETRIES=0
    until python3 -c "import redis; redis.Redis(host='${REDIS_HOST:-redis}', port=int('${REDIS_PORT:-6379}'), socket_connect_timeout=2).ping()" > /dev/null 2>&1 || [ "$RETRIES" -ge 15 ]; do
        RETRIES=$((RETRIES + 1))
        echo "Redis is unavailable ($RETRIES/15) - sleeping"
        sleep 2
    done
fi
echo "Redis check finished!"

# Run database migrations
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    echo "Running database migrations..."
    # Use 'heads' (plural) to safely handle any unexpected diverged branches.
    if ! alembic upgrade heads; then
        echo "ERROR: Database migration failed. Check alembic logs above."
        exit 1
    fi
    echo "Migrations complete."

    # Create or refresh the restricted runtime role (needs the new tables).
    if [ -n "${APP_DB_PASSWORD:-}" ] && [ -n "${DB_CHECK_URL:-}" ]; then
        psql "$CLEAN_DB_URL" -q -v app_password="$APP_DB_PASSWORD" -f /app/scripts/runtime_role.sql
        echo "Runtime database role ready."
    fi
fi

# Execute the main command
echo "Starting application: $@"
exec "$@"
