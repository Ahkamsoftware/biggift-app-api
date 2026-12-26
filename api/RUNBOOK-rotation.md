# Runbook — Secret Rotation

For every production secret: where it lives, how to rotate, order, blast radius, and verification. Production env is `.env` on the EC2 host (`/opt/biggift/api/.env`, `chmod 600`) or Railway service variables. Never commit real values; `.env.example` holds placeholders only.

General order for zero/low downtime: **set the new value alongside the old where possible → deploy/restart consumers → verify → revoke the old value.** For single-value secrets (JWT key, DB password), rotation requires a coordinated restart; schedule a maintenance window. The app refuses to boot in production with default/short secrets or wildcard CORS.

---

## 1. `SECURITY_SECRET_KEY` (JWT signing, HS256)

- **Where:** prod `.env` / Railway `SECURITY_SECRET_KEY`. Must be 32+ random chars.
- **Rotate:** `openssl rand -hex 32` → set new value → restart `app`, `celery_worker`, `celery_beat` (all verify tokens).
- **Blast radius:** all existing access/refresh tokens and setup/reset tokens are invalid immediately; users must log in again. No data loss.
- **Verify:** log in via `/api/v1/auth/admin/login`; use the app; confirm `/health/ready` 200. Old tokens return 401.

## 2. Database — owner and `biggift_app` runtime role

- **Where:** owner `DATABASE_URL`/`DB_DATABASE_URL` (migrations, entrypoint); runtime `APP_DATABASE_URL` + `APP_DB_PASSWORD` (app/workers). Postgres `POSTGRES_PASSWORD`.
- **Rotate runtime app password (preferred, no owner change):**
  ```sql
  -- as postgres/owner
  ALTER ROLE biggift_app PASSWORD '<new-strong-password>';
  ```
  Set `APP_DB_PASSWORD` (and the `biggift_app` URL) in prod env, then `docker compose -f docker-compose.prod.yml up -d app celery_worker celery_beat`. The entrypoint's `runtime_role.sql` also sets the role password from `APP_DB_PASSWORD` on boot.
- **Rotate owner/`POSTGRES_PASSWORD`:** change in Postgres (`ALTER USER`), update `POSTGRES_PASSWORD` and `DATABASE_URL`, recreate `postgres` **and** all consumers. Coordinate carefully; migrations use the owner URL.
- **Blast radius:** wrong URL/password → app and workers cannot reach DB (`/health/ready` 503, entrypoint `pg_isready`/migrations fail). The least-privilege role cannot alter schema or roles.
- **Verify:** `docker compose ... exec app sh -c 'echo $APP_DATABASE_URL'`; `/health/ready`; run an authenticated API call; confirm `current_user` is `biggift_app`.

## 3. `SECURITY_SUPERADMIN_PASSWORD` / email

- **Where:** prod env. Only used to seed the first super admin; changing it does **not** change an existing user's password.
- **Rotate the actual login password:** use the admin UI / change-password flow, or `scripts/create_superadmin.py` / auth service. Then update the env so a fresh boot/seed uses the new value.
- **Blast radius:** seed only; existing sessions unaffected until password change. Default `admin123` is refused in production.
- **Verify:** log in at `/login/admin`.

## 4. `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`

- **Where:** prod env / Railway. Webhook secret also configured in Razorpay dashboard.
- **Rotate:** generate new key pair in Razorpay; set env; for webhooks, update the dashboard signing secret and `RAZORPAY_WEBHOOK_SECRET` together, then restart app. Keep the old webhook secret active until in-flight events drain if the dashboard supports multiple secrets.
- **Blast radius:** checkout creation and payment-webhook signature verification. Webhook IP allowlist (`RAZORPAY_ALLOWED_WEBHOOK_IPS`) is separate.
- **Verify:** a test/ small live payment and a signed webhook return 2xx; `orders/routes_webhooks` logs no signature failures.

## 5. `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` (S3)

- **Where:** prod env. Use the scoped IAM policy `api/deploy/s3-app-policy.json` (one bucket, Get/Put/Delete only).
- **Rotate:** create a new IAM access key for the scoped user → set env → restart app/workers → verify upload/read/delete → deactivate the old key. Root/admin keys are deploy-only, never in the running app.
- **Blast radius:** media/product/catalogue uploads and serving. No bucket creation at boot.
- **Verify:** upload an image in admin, fetch it, delete it; check no `Unable to locate credentials` / `AccessDenied`.

## 6. Cloudinary `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET`

- **Where:** prod env. Only used when `APP_STORAGE_PROVIDER=cloudinary`; S3 is the default.
- **Rotate:** Cloudinary dashboard → regenerate API secret; update env; restart.
- **Verify:** an admin image upload. If storage is S3, Cloudinary health is `disabled` and these are unused.

## 7. Email `EMAIL_*` / SMTP / provider keys

- **Where:** `EMAIL_EMAILS_FROM_EMAIL`, `EMAIL_EMAILS_FROM_NAME`, and any SMTP/provider credentials in env.
- **Rotate:** update provider key/SMTP password; restart app + `celery_worker` (email tasks run in Celery).
- **Blast radius:** OTP, password reset, order/notification emails. Web/API still up; emails queue/fail in worker.
- **Verify:** trigger a password-reset OTP and confirm delivery; check `EmailLog` / worker logs.

## 8. `CELERY_BROKER_URL` / `CELERY_RESULT_BACKEND` / `REDIS_URL`

- **Where:** prod env. Redis is cache + broker + rate-limit + JWT blacklist.
- **Rotate (if Redis has auth):** update Redis `requirepass`/ACL and all URLs (`redis://:pass@redis:6379/...`), then recreate `redis`, `app`, `celery_worker`, `celery_beat`.
- **Blast radius:** cache, rate limiting, blacklist, async tasks. AOF persistence keeps queued tasks; blacklisted tokens may be lost on Redis data loss (logged-out tokens could validate until expiry — short-lived access tokens limit this).
- **Verify:** `/health` cache healthy; `celery -A app.core.celery_app inspect ping`; rate-limit headers present.

## 9. Backup `BACKUP_AGE_RECIPIENT` / rclone remote / `ALERT_WEBHOOK_URL`

- **Where:** `api/deploy/backup.sh`, `monitor.sh` env or cron environment; age identity is offline/private.
- **Rotate age keys:** generate new keypair (`age-keygen`), set new recipient on the server/cron, re-encrypt future backups; keep the old identity offline to decrypt older backups. rclone remote (`rclone config`) and alert webhook are rotated in their respective dashboards/config, then update cron env.
- **Verify:** `./deploy/backup.sh --local-only` then `./deploy/restore-test.sh <file> <identity>`; run `./deploy/monitor.sh` and confirm the webhook receives the test alert.

---

After any rotation: record the date and where the new value lives, confirm the old credential is revoked, and check `docker compose -f docker-compose.prod.yml logs --since 10m` (or Railway logs) for auth/permission errors. Never put real secrets in commits, runbooks, or tickets.
