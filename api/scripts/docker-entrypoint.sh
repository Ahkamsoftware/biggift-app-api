#!/bin/sh
# ==============================================================================
# Docker Entrypoint Script
# Runs database migrations before starting the application
# ==============================================================================

set -e

echo "Starting Docker entrypoint..."

# Wait for PostgreSQL
echo "Waiting for PostgreSQL..."
while ! pg_isready -h "${POSTGRES_HOST:-postgres}" -p "${POSTGRES_PORT:-5432}" -U "${POSTGRES_USER:-postgres}" > /dev/null 2>&1; do
    echo "PostgreSQL is unavailable - sleeping"
    sleep 2
done
echo "PostgreSQL is up!"

# Wait for Redis
echo "Waiting for Redis..."
while ! python3 -c "import redis; redis.Redis(host='${REDIS_HOST:-redis}', port=int('${REDIS_PORT:-6379}'), socket_connect_timeout=2).ping()" > /dev/null 2>&1; do
    echo "Redis is unavailable - sleeping"
    sleep 2
done
echo "Redis is up!"

# Run database migrations
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    echo "Running database migrations..."
    # Use 'heads' (plural) to safely handle any unexpected diverged branches.
    # After 2026-06-13_merge_heads.py is applied, this resolves to a single head.
    if ! alembic upgrade heads; then
        echo "ERROR: Database migration failed. Check alembic logs above."
        exit 1
    fi
    echo "Migrations complete."
fi

# Execute the main command
echo "Starting application: $@"
exec "$@"
