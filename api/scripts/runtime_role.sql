-- Least-privilege role for the running application. Run as the database owner,
-- after migrations. Idempotent. Requires: psql -v app_password=...
\set ON_ERROR_STOP on
SELECT 'CREATE ROLE biggift_app LOGIN'
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'biggift_app') \gexec
ALTER ROLE biggift_app LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO biggift_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC, biggift_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO biggift_app;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO biggift_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO biggift_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO biggift_app;
