# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**BigGift** is a multi-vendor e-commerce platform for corporate gifting and employee management. The backend is a FastAPI async API with PostgreSQL, Redis, and Celery.

## Development Commands

```bash
# Install dependencies
pip install -r requirements.txt
pip install -r requirements-dev.txt  # adds pytest, black, flake8, isort

# Setup environment
cp .env.example .env  # then fill in values

# Run database migrations
alembic upgrade head
alembic revision --autogenerate -m "description"  # create migration
alembic current                                    # check version
alembic history                                    # view history

# Start dev server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Start with Docker (preferred for dev)
docker-compose up -d
docker-compose exec app alembic upgrade head

# Celery worker
celery -A app.core.celery_app worker --loglevel=info -Q celery,default,priority,email,stock

# Run tests
pytest
pytest app/products/tests/test_admin_wizard.py   # single file
pytest --cov=app --cov-report=html               # with coverage

# Code quality
black app/
isort app/
flake8 app/
```

## Environment Configuration

All env vars are defined in `app/core/config.py` using `pydantic-settings` with namespaced prefixes. The merged `Settings` class inherits all of them:

| Prefix | Config Class | Key Variables |
|--------|-------------|---------------|
| `APP_` | `AppConfig` | `APP_ENV` (local/staging/production) |
| `DB_` | `DatabaseConfig` | `DB_DATABASE_URL` (asyncpg format), `DB_DATABASE_URL_READ_REPLICA` |
| `SECURITY_` | `SecurityConfig` | `SECURITY_SECRET_KEY`, `SECURITY_SUPERADMIN_EMAIL`, `SECURITY_SUPERADMIN_PASSWORD` |
| `CELERY_` | `CeleryConfig` | `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND` |
| `CLOUDINARY_` | `CloudinaryConfig` | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| `RAZORPAY_` | `RazorpayConfig` | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| `AWS_` | `AWSConfig` | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET` |
| `EMAIL_` | `EmailConfig` | `EMAIL_EMAILS_FROM_EMAIL`, `EMAIL_EMAILS_FROM_NAME` |

Database URL must use `postgresql+asyncpg://` driver. The config auto-converts `postgresql://` or `postgres://` URLs.

## Architecture

### Layers (non-negotiable per `.antigravity/rules.md`)

```
FastAPI Routes → Services → SQLAlchemy Models → PostgreSQL (async)
                    ↓
              Celery Tasks → Redis (broker/result backend)
                    ↓
              External: Cloudinary, Razorpay, AWS S3, SMTP
```

- **Routes**: Never access DB directly or contain business logic
- **Services**: All business logic lives here
- **Repositories**: DB access only — never import FastAPI or know about HTTP
- **Domain**: Models, schemas, enums

### `app/main.py` Bootstrap

`main.py` is a clean ~120-line declarative file. Implementation details live in dedicated `app/core/` modules:
- `core/lifespan.py` — startup (Redis init, super-admin seeding) and shutdown
- `core/middleware_setup.py` — CORS, trusted hosts, security headers, request logging
- `core/exception_handlers.py` — HTTP, validation, and general exception handlers
- `core/router_config.py` — registers all 7 domain routers
- `core/health_routes.py` — `/health`, `/health/live`, `/health/ready`
- `core/openapi_config.py` — OpenAPI tags, metadata, schema customization

### Router Hierarchy (3 levels)

```
app/main.py
  └── core/router_config.py  (Level 3: registry)
        ├── app/api/v1/auth/router.py      (Level 2: domain aggregator)
        ├── app/api/v1/admin/router.py
        ├── app/api/v1/vendor/router.py
        ├── app/api/v1/customer/router.py
        ├── app/api/v1/public/router.py
        ├── app/api/v1/system/router.py
        └── app/dashboard/router.py
              └── domain feature routers   (Level 1: actual endpoints)
```

All routes mount under `settings.API_V1_STR` (`/api/v1`).

### Module Structure

Each domain module under `app/` follows:
- `models.py` — SQLAlchemy ORM models
- `schemas.py` — Pydantic request/response schemas
- `services.py` / `service.py` — Business logic (never commits transactions)
- `routes.py` / `routes_*.py` — FastAPI routers (split by role when large)
- `dependencies.py` — FastAPI dependency injection
- `enums.py` — Enum definitions

### Key Domain Modules

**Auth & RBAC** (`app/auth/`, `app/rbac/`):
- JWT authentication via `app/auth/dependencies.py::get_current_user`
- Auth routes split into four sub-routers by user type: `admin_router`, `vendor_router`, `employee_router`, `customer_router`
- Two permission enforcement patterns in `app/rbac/dependencies.py`:
  - `@require_permission("PRODUCT:CREATE")` — decorator on route handler (requires `user` and `db` in kwargs)
  - `Depends(PermissionChecker("PRODUCT:READ"))` — dependency injection (preferred for new routes)
  - `@require_any_permission(...)` / `@require_all_permissions(...)` — multi-permission variants
- Permission constants live in `app/core/permissions.py` using `MODULE:ACTION` format
- `SUPER_ADMIN` bypasses all permission checks (resolved to `["*"]` permissions)
- Permissions version in JWT forces re-auth when permissions change

**User Types** (defined in `app/users/enums.py`):
- `SUPER_ADMIN` — Full platform access, bypasses RBAC
- `ADMIN` — Platform administration with ADMIN-scoped roles
- `VENDOR_ADMIN` — Vendor tenant admin with VENDOR-scoped roles
- `VENDOR_EMPLOYEE` — Vendor employee with limited vendor access
- `NORMAL_USER` — End customer

**Products** (`app/products/`): Routes split into `routes_public`, `routes_admin`, `routes_categories`, `routes_images`. Admin uses a 4-step wizard via `admin_step_routes.py`.

**Orders** (`app/orders/`): Routes split by concern — `routes_cart`, `routes_customer`, `routes_checkout`, `routes_webhooks`, `routes_admin`, `routes_disputes`. `cart_service_safe.py` and `checkout_service_safe.py` are the active implementations.

**Wallets** (`app/wallets/`): "Biggy Points" loyalty system; `ledger_service.py` manages point ledger, `funding_service.py` handles credits, `spend_service.py` handles redemption.

**Themes** (`app/themes/`): Brand-store theming with a publish state machine (`state_machine.py`), versioning service, SEO campaigns, and validation via `publish_validator.py`.

**Async Tasks** (`app/tasks/`): Celery task modules by domain — `email_tasks`, `order_tasks`, `wallet_tasks`, `stock_tasks`, `notification_tasks`, etc.

### Critical Patterns

**Transaction management** — Services must NEVER call `db.commit()`. Routes own transactions:
```python
# app/core/transaction.py
async with transactional(db):         # commits on success, rolls back on exception
    await service1.do_something(db)   # supports nested savepoints automatically
    await service2.do_something(db)
```

**Pagination utility** — use `paginate_query()` from `app/core/pagination.py`:
```python
from app.core.pagination import paginate_query, PaginatedParams
result = await paginate_query(db, query, Model, params, search_fields=["name"])
```

**Read-replica routing** — `app/core/db.py` uses `RoutingSession`: writes go to primary engine, reads (when not flushing) go to `engine_replica` if `DB_DATABASE_URL_READ_REPLICA` is set.

### Authentication Flow

```
POST /api/v1/auth/{type}/login → JWT access + refresh tokens
Bearer <token> → get_current_user() → User model
Depends(PermissionChecker("X:Y")) → PermissionResolver → check roles → allow/deny
```

## Docker Services

**Development** (`docker-compose.yml` + `docker-compose.override.yml` auto-merged):
- `app` — FastAPI with `--reload`, source mounted as volume
- `redis` — Redis 7 on port 6379
- `celery_worker` — 2 workers (debug)
- `celery_beat` — scheduler
- `flower` — Celery UI on port 5555
- PostgreSQL is **external** in dev (Supabase URL in `.env.example`)

**Production** (`docker-compose.prod.yml` — standalone):
- `postgres` — PostgreSQL 15 with persistent volume (`postgres_data`)
- `redis` — Redis 7 with persistent volume
- `app` — Gunicorn/Uvicorn (4 workers), production build target
- `celery_worker` — 4 workers, production build
- `nginx` — Reverse proxy on ports 80/443

## Production Deployment

`app/core/db.py` auto-detects local vs cloud postgres by hostname. When `DB_DATABASE_URL` points to `postgres` (container name), `localhost`, or `127.0.0.1`, SSL is disabled. For Supabase/cloud URLs, SSL + `prepared_statement_cache_size=0` (PgBouncer compat) are applied automatically.

| File | Purpose |
|------|---------|
| `docker-compose.prod.yml` | Standalone production compose (includes local postgres) |
| `.env.production` | Template — copy to `.env` and fill all `CHANGE_ME` values |
| `nginx/nginx.conf` | Production nginx with HTTP→HTTPS redirect |
| `deploy.sh` | EC2 from-scratch setup + update script |

Super admin is auto-seeded on startup from `SECURITY_SUPERADMIN_EMAIL` / `SECURITY_SUPERADMIN_PASSWORD` if no user with that email exists.
