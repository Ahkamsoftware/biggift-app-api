# BigGift Monorepo (`app` + `api`)

Full-stack corporate gifting platform with a **React + Vite + TypeScript** frontend (`app/`) and a **FastAPI + SQLAlchemy (Async) + PostgreSQL + Redis** backend (`api/`).

---

## Project Structure

```text
biggift-app-api/
├── api/                     # FastAPI backend (Docker / Python 3.12 / Alembic / Celery)
│   ├── alembic/             # Database migrations
│   ├── app/                 # Domain modules & core infrastructure
│   ├── scripts/             # Entrypoint, seeders & utilities
│   ├── Dockerfile           # Multi-stage production Dockerfile
│   ├── railway.toml         # Railway config for API service
│   └── .env.example         # Backend environment template
├── app/                     # React + Vite frontend
│   ├── src/                 # Pages, components, Redux slices, API clients
│   ├── server.mjs           # Production static + SPA server (supports gzip/brotli & $PORT)
│   ├── railway.toml         # Railway config for Frontend service
│   └── .env.example         # Frontend environment template
└── README.md
```

---

## Local Development Setup

### Prerequisites
- Docker & Docker Compose (for PostgreSQL 16 & Redis 7)
- Python 3.12+
- Node.js 18+ & npm

### 1. Start PostgreSQL & Redis

```bash
cd api
docker compose up -d db redis
```

### 2. Configure & Run Backend (`api`)

```bash
cd api
cp .env.example .env
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/alembic upgrade heads
.venv/bin/python scripts/seed_all.py
.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- API URL: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health/live`

### 3. Configure & Run Frontend (`app`)

```bash
cd app
cp .env.example .env
npm install
npm run dev
```

- Frontend URL: `http://localhost:8080`

---

## Deploy to Railway (Step-by-Step)

This monorepo deploys cleanly on **Railway** as **1 Project with 4 Services**:
1. **PostgreSQL** (Railway database plugin)
2. **Redis** (Railway database plugin)
3. **Backend API (`api`)** — Root Directory: `api`
4. **Frontend App (`app`)** — Root Directory: `app`

*(Optional 5th service: **Celery Worker** using Root Directory `api` if you need background email/alert queues.)*

---

### Step 1: Create Railway Project & Databases

1. Create a new project on [Railway](https://railway.app/) and connect this GitHub repository.
2. Click **+ New** → **Database** → **Add PostgreSQL**.
3. Click **+ New** → **Database** → **Add Redis**.

---

### Step 2: Deploy the Backend Service (`api`)

1. Click **+ New** → **GitHub Repo** → select this repository.
2. Open **Settings** for the new service:
   - **Service Name:** `biggift-api`
   - **Root Directory:** `api`
   - Railway automatically picks up `api/railway.toml` and `api/Dockerfile` (`production` stage, runs `alembic upgrade heads` on startup and binds `0.0.0.0:$PORT`).
3. Open **Variables** and add:

   | Variable | Value / Reference | Notes |
   | --- | --- | --- |
   | `APP_ENV` | `production` | Disables SQL echo logs |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | Automatically converts to `postgresql+asyncpg://` |
   | `REDIS_URL` | `${{Redis.REDIS_URL}}` | Used for cache & rate limiter |
   | `CELERY_BROKER_URL` | `${{Redis.REDIS_URL}}` | Celery broker URL |
   | `CELERY_RESULT_BACKEND` | `${{Redis.REDIS_URL}}` | Celery result backend |
   | `SECURITY_SECRET_KEY` | `<strong-random-64-char-hex>` | Generate with `openssl rand -hex 32` |
   | `SECURITY_SUPERADMIN_EMAIL` | `admin@yourdomain.com` | Created automatically on first startup |
   | `SECURITY_SUPERADMIN_PASSWORD` | `<strong-password>` | Change from default `admin123` |
   | `SECURITY_BACKEND_CORS_ORIGINS` | `["https://your-frontend.up.railway.app"]` | Update after Step 3 (`*` works temporarily) |
   | `APP_ALLOWED_HOSTS` | `["*"]` | Or your API domain list |
   | `RUN_MIGRATIONS` | `true` | Runs `alembic upgrade heads` automatically |
   | `WEB_CONCURRENCY` | `2` | Recommended for Railway memory limits |

   **Optional integrations (add when ready):**
   - **AWS S3 (`APP_STORAGE_PROVIDER=s3`):** `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET`
   - **Cloudinary (`APP_STORAGE_PROVIDER=cloudinary`):** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - **Razorpay:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - **Email:** `EMAIL_EMAILS_FROM_EMAIL`, `EMAIL_EMAILS_FROM_NAME`

4. Go to **Settings → Networking → Generate Domain** (target port **`8080`** when Railway uses `PORT=8080`) to get your backend URL (e.g. `https://biggift-app-api-production.up.railway.app`).
5. Verify `/health/live` returns HTTP `200`.

---

### Step 3: Seed Initial Data (First Deploy Only, Optional)

If you want initial categories, themes, and RBAC roles seeded into Railway Postgres, run once using the [Railway CLI](https://docs.railway.com/guides/cli):

```bash
railway link
railway service biggift-api
railway run python scripts/seed_all.py
```

---

### Step 4: Deploy the Frontend Service (`app`)

1. Click **+ New** → **GitHub Repo** → select the **same repository**.
2. Open **Settings**:
   - **Service Name:** `biggift-app`
   - **Root Directory:** `app`
   - Railway automatically picks up `app/railway.toml` and `app/Dockerfile`:
     - Build: `npm ci --include=dev && npm run build` (via Node 20 Dockerfile, bypassing Railpack)
     - Start: `npm run start` (runs `node server.mjs`, serving `dist/` with SPA fallback and `.br`/`.gz` compression on `$PORT`)
3. Open **Variables** and add:

   | Variable | Value | Notes |
   | --- | --- | --- |
   | `VITE_API_ENV` | `production` | Marks frontend build as production |
   | `VITE_API_BASE_URL` | `https://biggift-app-api-production.up.railway.app` | **No `:8080` and no trailing slash** (must be set before build!) |

   > **Important:** Vite embeds `VITE_API_BASE_URL` at **build time**. Whenever you change `VITE_API_BASE_URL`, trigger a **Redeploy** on the `app` service.

4. Go to **Settings → Networking → Generate Domain** to get your frontend URL (for example, `https://biggift-app-production.up.railway.app`).

---

### Step 5: Lock Down Backend CORS

Once both public Railway domains exist:
1. Open the **`biggift-api`** service → **Variables**.
2. Set `SECURITY_BACKEND_CORS_ORIGINS` to your frontend domain (JSON array or comma-separated):
   ```text
   ["https://biggift-app-production.up.railway.app"]
   ```
3. Wait for `biggift-api` to redeploy and test login / product browsing from the frontend URL.

---

### Optional: Deploy Celery Background Worker (`biggift-worker`)

1. Click **+ New** → **GitHub Repo** → same repo, **Root Directory:** `api`.
2. Add the same `DATABASE_URL`, `REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`, and `RUN_MIGRATIONS=false`.
3. Under **Settings → Deploy → Custom Start Command**, set:
   ```bash
   celery -A app.core.celery_app worker --loglevel=info --concurrency=2
   ```

---

### Common Railway Troubleshooting

- **Frontend calls `localhost:8000` in production:** Ensure `VITE_API_BASE_URL` is set in the `app` service Variables (without a trailing slash) and trigger a fresh **Redeploy** so `vite build` bundles the value.
- **CORS error in browser console:** Check that `SECURITY_BACKEND_CORS_ORIGINS` on `biggift-api` includes the exact `https://...` origin of `biggift-app` (no trailing slash).
- **Database connection or SSL error:** Use `${{Postgres.DATABASE_URL}}`. Both `app/core/db.py` and `alembic/env.py` automatically convert `postgresql://` to `postgresql+asyncpg://` and disable forced TLS for Railway's `.railway.internal` network.
- **Check health endpoints:**
  - `GET https://<api-domain>/health/live` (process alive)
  - `GET https://<api-domain>/health/ready` (database reachable)
  - `GET https://<api-domain>/health` (database + cache + Cloudinary status)

---

## Deploy Frontend (`app/`) to Netlify

If you prefer hosting the **frontend (`app/`)** on **Netlify** while keeping the **backend (`api/`)** on **Railway**:

1. In Netlify, click **Add new site → Import an existing project** and select this GitHub repository.
2. Netlify will pick up `netlify.toml` (at repo root) or `app/netlify.toml` (if **Base directory** is set to `app`):
   - **Base directory:** `app`
   - **Build command:** `npm ci --include=dev && npm run build`
   - **Publish directory:** `dist` (resolved inside `app/` as `app/dist`)
   - SPA routing (`/* -> /index.html 200`) is configured via `netlify.toml`, `app/netlify.toml`, and `app/public/_redirects`.
3. Under **Site configuration → Environment variables**, add:

   | Variable | Value |
   | --- | --- |
   | `VITE_API_ENV` | `production` |
   | `VITE_API_BASE_URL` | `https://biggift-app-api-production.up.railway.app` |

4. Trigger a deploy to get your Netlify URL (e.g. `https://your-site.netlify.app`).
5. On **Railway (`biggift-api`) → Variables**, update CORS and email link base URL to match your Netlify site, then redeploy:
   ```text
   SECURITY_BACKEND_CORS_ORIGINS=["https://your-site.netlify.app"]
   FRONTEND_BASE_URL=https://your-site.netlify.app
   ```

> **Note:** `app/bun.lockb` is an older unused lockfile alongside `app/package-lock.json`. If Netlify's build step tries `bun install` instead of `npm` and fails on missing dependencies, remove the stale lockfile with `git rm app/bun.lockb` and push.
