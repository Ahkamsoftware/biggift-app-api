# BigGift — Production Deployment Guide

> **Live URL:** https://api.biggift.in  
> **Server:** AWS EC2 · Ubuntu 22.04 · `/opt/biggift`  
> **Branch deployed:** `feature/latest_prod`  
> **Stack:** FastAPI · PostgreSQL 15 · Redis 7 · Celery · Nginx · Docker Compose

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Prerequisites (one-time)](#2-prerequisites-one-time)
3. [First-Time Server Setup](#3-first-time-server-setup)
4. [Day-to-Day Deployments](#4-day-to-day-deployments)
5. [Environment Variables](#5-environment-variables)
6. [SSL Certificates](#6-ssl-certificates)
7. [Useful Commands](#7-useful-commands)
8. [Troubleshooting](#8-troubleshooting)
9. [Migration Rules](#9-migration-rules)

---

## 1. Architecture Overview

```
Internet
   │
   ▼
Nginx (port 80 → 443 redirect, TLS termination)
   │
   ▼
FastAPI / Gunicorn  ◄──►  PostgreSQL 15  (persistent volume)
       │
       ├──► Redis 7           (Celery broker + cache, persistent volume)
       │
       ├──► Celery Worker     (async tasks — email, orders, stock, wallet)
       └──► Celery Beat       (scheduled/periodic tasks)
```

### Docker services (`docker-compose.prod.yml`)

| Container | Image | Role |
|---|---|---|
| `biggift_app` | `biggift-api:latest` | FastAPI (4 Gunicorn/Uvicorn workers) |
| `biggift_celery_worker` | `biggift-api:latest` | Async task worker (4 concurrent) |
| `biggift_celery_beat` | `biggift-api:latest` | Periodic task scheduler |
| `biggift_postgres` | `postgres:15-alpine` | Primary database |
| `biggift_redis` | `redis:7-alpine` | Cache + Celery broker |
| `biggift_nginx` | `nginx:alpine` | Reverse proxy + TLS |

### Startup sequence (enforced by Docker healthchecks)

```
postgres (healthy) ─┐
                    ├─► app (migrations → gunicorn) ─► nginx
redis    (healthy) ─┘
                    └─► celery_worker
                    └─► celery_beat
```

The app container runs **database migrations automatically** on every start before accepting traffic (`scripts/docker-entrypoint.sh`).

---

## 2. Prerequisites (one-time)

These are already done on the current server. Only needed when provisioning a **new** server.

### EC2 / firewall
- Ubuntu 22.04
- Security group: ports **22**, **80**, **443** open inbound
- At least **8 GB** disk (Docker images + DB data)

### DNS
Point an **A record** for your domain to the EC2 public IP before running Certbot.

| Record | Type | Value |
|---|---|---|
| `api.biggift.in` | A | `<EC2 public IP>` |

### Install Docker
```bash
sudo apt-get update
sudo apt-get install -y curl git ca-certificates gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER   # re-login after this
```

---

## 3. First-Time Server Setup

Run **once** on a fresh server after DNS is pointing to it.

### Step 1 — Clone the repo
```bash
sudo git clone -b feature/latest_prod https://github.com/Ahkamsoftware/biggift.git /opt/biggift
sudo chown -R $USER:$USER /opt/biggift
cd /opt/biggift
```

### Step 2 — Create `.env`
```bash
cp .env.production .env
nano .env   # fill in every CHANGE_ME value (see Section 5)
```

### Step 3 — Get SSL certificate
> DNS must already resolve to this server. Port 80 must be free (nginx not running yet).

```bash
sudo apt-get install -y certbot
sudo certbot certonly --standalone -d api.biggift.in \
  --non-interactive --agree-tos -m your-email@domain.com

mkdir -p nginx/ssl
sudo cp /etc/letsencrypt/live/api.biggift.in/fullchain.pem nginx/ssl/cert.pem
sudo cp /etc/letsencrypt/live/api.biggift.in/privkey.pem   nginx/ssl/key.pem
sudo chown $USER:$USER nginx/ssl/cert.pem nginx/ssl/key.pem
```

### Step 4 — Add SSL auto-renewal cron
```bash
(sudo crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet && cp /etc/letsencrypt/live/api.biggift.in/fullchain.pem /opt/biggift/nginx/ssl/cert.pem && cp /etc/letsencrypt/live/api.biggift.in/privkey.pem /opt/biggift/nginx/ssl/key.pem && docker exec biggift_nginx nginx -s reload") | sudo crontab -
```

### Step 5 — Build and start
```bash
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

### Step 6 — Verify
```bash
docker compose -f docker-compose.prod.yml ps
curl https://api.biggift.in/health
```

Expected response:
```json
{"status": "ok", "services": {"database": {"status": "healthy"}, "cloudinary": {"status": "healthy"}, "cache": {"status": "healthy"}}}
```

---

## 4. Day-to-Day Deployments

### Standard code update

```bash
cd /opt/biggift
./deploy.sh update
```

This single command:
1. Pulls latest code from `feature/latest_prod`
2. Rebuilds `app`, `celery_worker`, `celery_beat` images
3. Restarts those containers (postgres and redis keep running)
4. Migrations run automatically on startup

**Nginx is not restarted** unless you change `nginx/nginx.conf`. If you do:
```bash
docker compose -f docker-compose.prod.yml restart nginx
```

### What triggers a rebuild?

| Change | Command needed |
|---|---|
| Python code / bug fix | `./deploy.sh update` |
| New migration | `./deploy.sh update` (migrations run automatically) |
| New package in `requirements.txt` | `./deploy.sh update` (build is `--no-cache`) |
| `nginx/nginx.conf` change | `./deploy.sh update` + `docker compose -f docker-compose.prod.yml restart nginx` |
| `.env` change | `docker compose -f docker-compose.prod.yml up -d` (no rebuild needed) |

---

## 5. Environment Variables

The `.env` file lives at `/opt/biggift/.env`. **Never commit it to git.**

All variables and their prefixes:

| Prefix | What it configures |
|---|---|
| `APP_` | App environment (`APP_ENV=production`) |
| `DB_` | PostgreSQL connection (`DB_DATABASE_URL`) |
| `SECURITY_` | JWT secret, superadmin credentials |
| `CELERY_` | Redis broker/result backend URLs |
| `CLOUDINARY_` | Image storage credentials |
| `RAZORPAY_` | Payment gateway keys + webhook secret |
| `AWS_` | S3 bucket for exports/backups |
| `EMAIL_` | From-address for transactional email |
| `MAIL_` | SMTP credentials (FastAPI-Mail) |
| `POSTGRES_*` | Used by the postgres Docker container itself |

> See `.env.production` for the full template with descriptions.

### Minimum required for production

```
POSTGRES_PASSWORD          # strong random password
SECURITY_SECRET_KEY        # openssl rand -hex 32
SECURITY_SUPERADMIN_EMAIL
SECURITY_SUPERADMIN_PASSWORD
CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET
RAZORPAY_KEY_ID / KEY_SECRET / WEBHOOK_SECRET
```

After changing `.env`, restart app (no rebuild needed):
```bash
docker compose -f docker-compose.prod.yml up -d
```

---

## 6. SSL Certificates

Certificates are managed by **Let's Encrypt / Certbot** and mounted into the nginx container.

| File on server | Mounted as in nginx container |
|---|---|
| `nginx/ssl/cert.pem` | `/etc/nginx/ssl/cert.pem` |
| `nginx/ssl/key.pem` | `/etc/nginx/ssl/key.pem` |

These files are in `.gitignore` — **never commit them**.

### Current certificate
- **Domain:** `api.biggift.in`
- **Expires:** 2026-08-21
- **Auto-renews:** daily at 03:00 via root crontab (see Step 4 above)

### Manual renewal (if needed)
```bash
sudo certbot renew --force-renewal
sudo cp /etc/letsencrypt/live/api.biggift.in/fullchain.pem /opt/biggift/nginx/ssl/cert.pem
sudo cp /etc/letsencrypt/live/api.biggift.in/privkey.pem   /opt/biggift/nginx/ssl/key.pem
docker exec biggift_nginx nginx -s reload
```

---

## 7. Useful Commands

```bash
# --- Status ---
docker compose -f docker-compose.prod.yml ps

# --- Live logs ---
docker logs biggift_app -f
docker logs biggift_celery_worker -f
docker logs biggift_nginx -f

# --- Health check ---
curl https://api.biggift.in/health
curl https://api.biggift.in/health/ready   # DB reachable?
curl https://api.biggift.in/health/live    # process alive?

# --- Restart one service ---
docker compose -f docker-compose.prod.yml restart app
docker compose -f docker-compose.prod.yml restart nginx

# --- Full restart (no data loss — volumes persist) ---
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml up -d

# --- Run a migration manually ---
docker exec biggift_app alembic upgrade head
docker exec biggift_app alembic current
docker exec biggift_app alembic history

# --- Open a DB shell ---
docker exec -it biggift_postgres psql -U biggift -d biggift_db

# --- Check disk space (keep >20% free) ---
df -h /
docker system df

# --- Free Docker build cache when disk is low ---
docker builder prune -af
```

---

## 8. Troubleshooting

### App container is `unhealthy`

```bash
docker logs biggift_app --tail 50
```

Common causes:

| Error message | Fix |
|---|---|
| `Redis is unavailable - sleeping` (loop) | Check Redis is on the same Docker network: `docker network inspect biggift_backend` |
| `SSL upgrade rejected` during migrations | `DB_DATABASE_URL` host must be `postgres` (container name) for local DB, not a Supabase URL |
| `DuplicateColumnError` in migration | Use `ADD COLUMN IF NOT EXISTS` — see Section 9 |
| `no space left on device` during build | Run `docker builder prune -af` to free build cache |
| App starts but returns 502 | Check gunicorn is binding on `0.0.0.0:8000`: `docker logs biggift_app` |

### Nginx won't start

```bash
docker logs biggift_nginx
```

Common causes:
- `cert.pem` / `key.pem` missing from `nginx/ssl/` → re-copy from `/etc/letsencrypt/live/`
- App container not healthy yet → nginx waits for it; check app logs first

### Celery tasks not processing

```bash
docker logs biggift_celery_worker --tail 30
# Confirm queues are registered
docker exec biggift_celery_worker celery -A app.core.celery_app inspect active_queues
```

### Database connection issues

```bash
# Test DB directly
docker exec biggift_postgres pg_isready -U biggift -d biggift_db

# Check DB_DATABASE_URL in compose env
docker inspect biggift_app | grep DB_DATABASE_URL
```

---

## 9. Migration Rules

Migrations run automatically every time the app container starts. Follow these rules to avoid breaking deploys.

### ✅ Always write idempotent migrations

Use `IF NOT EXISTS` / `IF EXISTS` for structural changes so a migration is safe to run on any database state:

```python
# ✅ Safe — works whether column exists or not
def upgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text(
        "ALTER TABLE my_table ADD COLUMN IF NOT EXISTS new_col TEXT"
    ))

# ❌ Unsafe — crashes if column already exists
def upgrade() -> None:
    with op.batch_alter_table('my_table') as batch_op:
        batch_op.add_column(sa.Column('new_col', sa.Text()))
```

### ✅ Never duplicate columns across migrations

If `migration_A` creates a table with a column, `migration_B` must not try to add the same column again. Check the initial `create_table` call before writing an `add_column` migration.

### ✅ Create migrations locally, test before pushing

```bash
# On your local machine
alembic revision --autogenerate -m "add_my_feature"
alembic upgrade head   # test it applies cleanly
alembic downgrade -1   # test it reverses cleanly
alembic upgrade head   # apply again
# then commit and push
```

### ✅ Use `alembic merge` for parallel branches

If two developers create migrations on separate branches:
```bash
alembic merge -m "merge_heads" head1_revision head2_revision
```

---

## Files in This Repo Related to Deployment

| File | Purpose |
|---|---|
| `deploy.sh` | Main deploy script — use this for all updates |
| `docker-compose.prod.yml` | Production container definitions |
| `docker-compose.yml` | Development only — **do not use on server** |
| `Dockerfile` | Multi-stage build (dev + production targets) |
| `scripts/docker-entrypoint.sh` | Waits for DB/Redis, runs migrations, starts gunicorn |
| `scripts/init-db.sh` | Postgres container init (runs once on first boot) |
| `nginx/nginx.conf` | Nginx reverse proxy config (HTTP→HTTPS, rate limiting) |
| `nginx/ssl/cert.pem` | TLS certificate — **not in git**, copied from Certbot |
| `nginx/ssl/key.pem` | TLS private key — **not in git**, copied from Certbot |
| `.env.production` | Template for `.env` — fill in and rename, never commit the filled version |
| `alembic/env.py` | Alembic migration runner — detects local vs cloud DB for SSL |
