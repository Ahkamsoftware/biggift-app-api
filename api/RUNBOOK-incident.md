# Runbook — Incident Response

Stack: FastAPI + Celery + PostgreSQL 15/16 + Redis, behind nginx (EC2 `docker-compose.prod.yml`) or Railway services (`biggift-app-api`, Postgres, Redis, worker). Frontend is the React/Vite static host (Netlify or `app/server.mjs`).

## 0. Triage (first 5 minutes)

```bash
# EC2 / compose
cd /opt/biggift/api
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs --tail=80 app nginx postgres redis celery_worker

# Railway
railway logs biggift-api
railway logs <postgres-service>
```

- Health: `curl -s https://api.biggift.in/health/ready` (DB) and `/health` (DB + cache + storage). `/health/live` is process-only.
- If the public site is down but the API is healthy, check nginx/frontend host separately.
- Recent deploys? `docker image inspect biggift-api:previous` and the deploy log. Most regressions are a bad deploy or a migration.

## 1. Contain

- **Bad deploy:** roll back the app image (does NOT revert DB migrations):
  ```bash
  cd /opt/biggift/api
  VERSION=previous docker compose -f docker-compose.prod.yml up -d --no-deps app celery_worker celery_beat
  docker compose -f docker-compose.prod.yml exec -T nginx nginx -s reload
  ```
  `deploy.sh update` also does this automatically after failed health checks.
- **Stop background work without losing data:** scale workers to 0 if Celery/email tasks are amplifying an incident:
  `docker compose -f docker-compose.prod.yml stop celery_worker celery_beat`
- **Under attack / abuse:** nginx rate limit zone `api_limit` (10 r/s, burst 20) is already on; tighten or block at the edge/security group. Do not open wide CORS or disable auth to "test".
- **DB overload:** check `pg_stat_activity`; the app connects as `biggift_app` (least privilege) and cannot drop/alter schema. Kill only the offending query as the owner/postgres user, not the app role.

## 2. Preserve evidence

- Snapshot logs before restarting/recreating:
  ```bash
  docker compose -f docker-compose.prod.yml logs --no-log-prefix app nginx > /tmp/incident-app-$(date -u +%Y%m%dT%H%M%SZ).log
  ```
- Record the time window, affected endpoints, request IDs (`X-Request-ID`), and any 5xx/429/401 spike. `deploy/monitor.sh` alerts and nginx access logs are the primary sources.
- Do not delete `backups/`, `pg_dump` files, or the `postgres_data` volume.

## 3. Recover

- **App/crashed worker:** `docker compose -f docker-compose.prod.yml up -d --no-deps app celery_worker celery_beat`; watch `/health/ready`.
- **Postgres:** container has healthcheck + `restart: always`. If it won't start, check disk (`df -h`), volume `postgres_data`, and `docker compose ... logs postgres`. Restore from backup only as a last resort (see below).
- **Redis:** cache/broker only; safe to restart. Celery will reconnect; queued tasks in the broker may be lost if Redis has no persistence — the prod compose enables AOF.
- **Restore a backup (throwaway first, never over prod blindly):**
  ```bash
  # encrypted local snapshot
  ./deploy/restore-test.sh backups/<file>.sql.gz.age /path/to/age-identity.txt
  # then, only if verified, restore into prod during maintenance:
  age -d -i /path/to/key.txt backups/<file>.sql.gz.age | gunzip | \
    docker compose -f docker-compose.prod.yml exec -T postgres \
    psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
  ```
  Migrations are not auto-downgraded; if a migration is destructive, restore the pre-deploy snapshot (`deploy/backup.sh --local-only` runs before every deploy when `BACKUP_AGE_RECIPIENT` is set).
- **Frontend outage page:** the service worker serves `offline.html` for network/502/503/504; verify the static host and `app/server.mjs` are running and that `VITE_API_BASE_URL` points at the reachable API.

## 4. Post-mortem

Within a day, write a short note: timeline, impact, root cause, detection (did monitor alert?), containment, what was lost, and the follow-up. Update `SECURITY_PLAN.md` / `PENTEST.md` if a security gap was found. Add a regression test where practical (the hardening suite lives in `api/tests/test_hardening.py`).

## Key paths

- Deploy: `api/deploy.sh` · prod compose: `api/docker-compose.prod.yml` · nginx: `api/nginx/nginx.conf`
- Backups: `api/deploy/backup.sh`, `restore-test.sh` · monitor: `api/deploy/monitor.sh`
- Runtime DB role: `api/scripts/runtime_role.sql` · entrypoint: `api/scripts/docker-entrypoint.sh`
- Railway: env vars and deploy history in the Railway dashboard; `RUN_MIGRATIONS=true` runs `alembic upgrade heads` on app start.
