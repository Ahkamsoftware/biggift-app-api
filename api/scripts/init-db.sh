#!/bin/bash
# ==============================================================================
# PostgreSQL Initialization Script
# Runs automatically on first container start
# ==============================================================================

set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Create extensions
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    CREATE EXTENSION IF NOT EXISTS "pg_trgm";
    
    -- Grant privileges
    GRANT ALL PRIVILEGES ON DATABASE $POSTGRES_DB TO $POSTGRES_USER;
    
    -- Log
    SELECT 'Database initialized successfully' AS status;
EOSQL

echo "PostgreSQL initialization completed"
