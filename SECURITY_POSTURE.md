# Security Posture

Last updated: 2026-12-26

## Scorecard

| Layer | Baseline | Current | Target | Notes |
|-------|----------|---------|--------|-------|
| Edge / TLS | 40% | 80% | 90% | HSTS 2y, headers, TLS1.2+, TRACE 405, server_tokens off; preload + real-domain cert owner step |
| Containers | 30% | 85% | 85% | no-new-privileges, cap_drop ALL + minimal add, non-root app/frontend; verified healthy |
| Backend | 60% | 85% | 90% | CORS locked, docs off prod, generic errors, no enumeration, CSP report endpoint, log redaction |
| Frontend | 50% | 65% | 85% | SPA security headers + report-only CSP + offline page; consent N/A (no tracking); SEO/JSON-LD/404-status still pending |
| Data / DB | 40% | 85% | 90% | Least-privilege runtime role tested; encrypted backups + restore tested; scoped S3 policy documented (IAM owner step) |
| Secrets | 50% | 75% | 90% | gitleaks CI + clean tree/history; `.env` chmod 600; prod secret boot validation; rotation runbook |
| Supply chain | 30% | 85% | 85% | gitleaks + pip-audit + npm high/critical gate (blocking); majors upgraded; 2 accepted low Quill advisories |
| Monitoring | 20% | 70% | 80% | monitor.sh + alerts + CSP reporting + runbooks; cron/webhook/remote-backup owner setup |
| **Overall** | **40%** | **82%** | **85%** | |

## What changed this phase

- **Deploy (`api/deploy.sh`, `api/nginx/nginx.conf`)**: validate nginx before reload; recreate the nginx container when the bind-mounted config changes; `chmod 600` env files; safe optional-env reader; image-tag rollback; pre-deploy encrypted snapshot; required-var validation.
- **Runtime (`api/docker-compose.prod.yml`, both Dockerfiles)**: dropped Linux capabilities and privilege escalation for every service; non-root frontend image; gunicorn home dir fix; Celery worker/beat healthcheck/schedule fixes; trusted forwarded headers for the proxy.
- **Data (`api/scripts/runtime_role.sql`, `api/app/core/db.py`, `api/scripts/docker-entrypoint.sh`, `api/deploy/`)**: restricted `biggift_app` role, `APP_DATABASE_URL` runtime/owner split, idempotent role provisioning, scoped S3 policy, encrypted `age` backups with rclone off-site and a tested restore script.
- **App (`api/app/core/`)**: explicit CORS methods/headers + prod wildcard refusal; generic 500/health errors; no account enumeration; HSTS 2y; query-string log filter; CSP report endpoint and router; prod docs disabled; super-admin seed race handled.
- **Frontend (`app/server.mjs`, both `netlify.toml`, `app/public/`)**: security headers + report-only CSP + Reporting-Endpoints on the static host; `security.txt`; offline page and service-worker outage handling.
- **Dependencies (`app/`, branch `chore/dependency-upgrades`)**: `jspdf` 3→4.2.1 (critical), `react-router-dom` 6→7.18.8 (high), `xlsx` 0.18.5→0.20.3 via the official SheetJS CDN build, `react-quill`→`react-quill-new` (Quill 2), plus compatible transitive bumps. Production audit 9 findings (1 critical / 2 high / 6 moderate) → 2 low; high/critical CI gate blocking; build + full e2e 78/78 green.
- **CI / supply chain (`.github/`, `.gitleaks.toml`)**: gitleaks block, pip-audit, npm audit high/critical blocking gate + informational full report, Dependabot for all ecosystems.
- **Docs**: `SECURITY_PLAN.md`, `PENTEST.md`, `api/RUNBOOK-incident.md`, `api/RUNBOOK-rotation.md`.

## Accepted risks

- **No upstream fix available at audit time:** `python-jose` PYSEC-2026-4298, `ecdsa` PYSEC-2026-1325 (transitive; JWT alg is HS256, ECDSA code path unused), `pillow` CVE-2026-137940. CI ignores these specific IDs; revisit on each audit.
- **Residual low Quill advisory (accepted):** after the 2026-12-26 upgrade, `npm audit --omit=dev` is down from 9 findings (1 critical, 2 high, 6 moderate) to **2 low**, both GHSA-v3m3-f69x-jf25 (`quill@2.0.3`, XSS via the editor's HTML export). No patched Quill release exists on npm (2.0.3 is latest); the wrapper downgrade npm suggests is a regression. The editor is admin/vendor-only authoring, and every stored HTML render is sanitized via DOMPurify/`safeHtml`. Reassess when Quill >2.0.3 or react-quill-new ships an update.
- **Cleared in the same dependency pass:** `jspdf` 3→4.2.1 (critical), `react-router-dom` 6→7.18.8 (high), `xlsx` 0.18.5→0.20.3 via the official SheetJS CDN tarball (prototype pollution/ReDoS; the app only writes exports), `react-quill`→`react-quill-new` (Quill 2), plus compatible transitive bumps (glob/minimatch/sucrase/yaml/source-map-js).
- **CSP is report-only** on the SPA until violation reports are reviewed; the API keeps a strict enforcing CSP for its own (docs-disabled) responses.
- **No analytics/marketing tags exist**, so no cookie-consent banner is shown (the guide explicitly allows this). If GA/pixels are added, the consent store/banner/gated-loader must be built before the tags.

## Deferred / owner actions

See the `[~]` and `[ ]` items in `SECURITY_PLAN.md`: real AWS IAM scoped user, age/rclone backup secrets + off-site cron, HSTS preload decision, monitor cron + webhook, production/staging pentest, and frontend SEO/JSON-LD/404-status plus footer legal links.
