# Security Posture

Last updated: 2026-12-26

## Scorecard

| Layer | Baseline | Current | Target | Notes |
|-------|----------|---------|--------|-------|
| Edge / TLS | 40% | 80% | 90% | HSTS 2y, headers, TLS1.2+, TRACE 405, server_tokens off; preload + real-domain cert owner step |
| Containers | 30% | 85% | 85% | no-new-privileges, cap_drop ALL + minimal add, non-root app/frontend; verified healthy |
| Backend | 60% | 85% | 90% | CORS locked, docs off prod, generic errors, no enumeration, CSP report endpoint, log redaction |
| Frontend | 50% | 65% | 85% | SPA security headers + report-only CSP + offline page; consent N/A (no tracking); SEO/JSON-LD deferred on WIP branch |
| Data / DB | 40% | 85% | 90% | Least-privilege runtime role tested; encrypted backups + restore tested; scoped S3 policy documented (IAM owner step) |
| Secrets | 50% | 75% | 90% | gitleaks CI + clean tree/history; `.env` chmod 600; prod secret boot validation; rotation runbook |
| Supply chain | 30% | 70% | 85% | Dependabot + pip-audit + npm audit reporting; major upgrades and a few no-fix CVEs remain |
| Monitoring | 20% | 70% | 80% | monitor.sh + alerts + CSP reporting + runbooks; cron/webhook/remote-backup owner setup |
| **Overall** | **40%** | **77%** | **85%** | |

## What changed this phase

- **Deploy (`api/deploy.sh`, `api/nginx/nginx.conf`)**: validate nginx before reload; recreate the nginx container when the bind-mounted config changes; `chmod 600` env files; safe optional-env reader; image-tag rollback; pre-deploy encrypted snapshot; required-var validation.
- **Runtime (`api/docker-compose.prod.yml`, both Dockerfiles)**: dropped Linux capabilities and privilege escalation for every service; non-root frontend image; gunicorn home dir fix; Celery worker/beat healthcheck/schedule fixes; trusted forwarded headers for the proxy.
- **Data (`api/scripts/runtime_role.sql`, `api/app/core/db.py`, `api/scripts/docker-entrypoint.sh`, `api/deploy/`)**: restricted `biggift_app` role, `APP_DATABASE_URL` runtime/owner split, idempotent role provisioning, scoped S3 policy, encrypted `age` backups with rclone off-site and a tested restore script.
- **App (`api/app/core/`)**: explicit CORS methods/headers + prod wildcard refusal; generic 500/health errors; no account enumeration; HSTS 2y; query-string log filter; CSP report endpoint and router; prod docs disabled; super-admin seed race handled.
- **Frontend (`app/server.mjs`, both `netlify.toml`, `app/public/`)**: security headers + report-only CSP + Reporting-Endpoints on the static host; `security.txt`; offline page and service-worker outage handling.
- **CI / supply chain (`.github/`, `.gitleaks.toml`)**: gitleaks block, pip-audit, npm audit (reporting), Dependabot for all ecosystems.
- **Docs**: `SECURITY_PLAN.md`, `PENTEST.md`, `api/RUNBOOK-incident.md`, `api/RUNBOOK-rotation.md`.

## Accepted risks

- **No upstream fix available at audit time:** `python-jose` PYSEC-2026-4298, `ecdsa` PYSEC-2026-1325 (transitive; JWT alg is HS256, ECDSA code path unused), `pillow` CVE-2026-137940. CI ignores these specific IDs; revisit on each audit.
- **Frontend advisories needing major work:** `xlsx` (prototype pollution / ReDoS, no npm fix; the app only *writes* exports, does not parse untrusted workbooks), `react-quill`/`quill` XSS (HTML is sanitized via DOMPurify/`safeHtml` before render), `jspdf` and `react-router-dom` majors. Tracked in `SECURITY_PLAN.md`; npm audit is non-blocking until cleared.
- **CSP is report-only** on the SPA until violation reports are reviewed; the API keeps a strict enforcing CSP for its own (docs-disabled) responses.
- **No analytics/marketing tags exist**, so no cookie-consent banner is shown (the guide explicitly allows this). If GA/pixels are added, the consent store/banner/gated-loader must be built before the tags.

## Deferred / owner actions

See the `[~]` and `[ ]` items in `SECURITY_PLAN.md`: real AWS IAM scoped user, age/rclone backup secrets + off-site cron, HSTS preload decision, monitor cron + webhook, production/staging pentest, frontend SEO/JSON-LD/404-status and footer legal links (blocked behind the uncommitted `app/src` WIP branch), and the major dependency upgrades.
