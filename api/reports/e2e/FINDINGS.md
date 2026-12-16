# BigGift admin flows: E2E test findings (14–15 Dec 2026)

## Result

| | |
|---|---|
| Test cases | 1,020 (8 modules), all automated |
| Passed | **1,019** |
| Failed | **0** |
| Skipped | 1: a dummy-id probe that returns 404, covered by a dedicated test with a real record |
| Server errors (5xx) during the run | **0** (the first runs had dozens) |
| Requests per run | about 1,200, covering 406 endpoints |
| Bugs found and fixed | 45+ (6 critical security) |

| Case type | Count | Examples |
|---|---:|---|
| Positive | 138 | Full product wizard (4 steps, then publish), blog/banner/case study/catalogue create, publish and edit, theme wizard, lead to customer conversion, admin credit, then client allocates points to an employee |
| Negative | 127 | Missing or invalid fields, blank titles, end date before start, fake PNG, PDF passed as image, 11 MB file, unknown ids, duplicate slugs and emails |
| Edge | 16 | Unicode and very long names, duplicate curation, empty bulk lists, paging limits |
| Security | 730 | Every admin/vendor endpoint probed with no token and with customer, client-admin and employee tokens; SQL injection; script URLs; SVG/HTML uploads; privilege escalation |

Uploads are stored locally (`APP_ENV=local` with no AWS keys). Files go to `api/media/` and are served from `http://localhost:8001/media/...`. To switch to S3, set `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `AWS_S3_BUCKET`.

## Critical security bugs (fixed)

| # | Bug | Fix |
|---|---|---|
| 1 | **Sending `{}` to `/auth/admin/login` returned a super-admin token.** The login schemas used the demo email and password as field *defaults*, and the same values were published in `/openapi.json`. Every login endpoint was affected. | `app/auth/schemas.py`: credentials are now required and the docs show placeholder values. |
| 2 | **Unauthenticated backdoor `GET /auth/temp-fix-user-8`.** It rewrote the VENDOR_ADMIN role and assigned it to user 8. | Removed from `app/auth/routes.py`. |
| 3 | **A client admin could add money to their own wallet.** `POST /vendor/wallet/purchase` with any made-up `payment_reference` credited the wallet. | `app/wallets/routes.py`: platform admins only, with `vendor_id` required. |
| 4 | **Any signed-in user could run data exports** (users, orders, products), and admins got a 500. | `app/exports/api.py`: platform admins, or a client admin within their own company (users export excluded). |
| 5 | **Production could boot with `admin123` / `changeme_in_production`** if the env vars were missing. | `app/core/config.py`: the app refuses to start in production with default secrets. |
| 6 | **Stored-XSS vectors:** `javascript:` URLs accepted in blog/banner redirect links and vendor website/logo; SVG accepted by the media library. | `app/core/url_safety.py` (`SafeLink`) applied to those schemas; SVG removed from the media library allow-list. |

## Access-control bugs (fixed)

7. Customers and employees could read platform analytics: orders, revenue, users and wallets (`/admin/analytics/*`). These are now limited to platform admins, plus client admins scoped to their own company.
8. Any signed-in user, employees included, could list a client's staff. Employees could also export colleagues' emails as CSV and open colleague details. All three now require `EMPLOYEE_VIEW`.
9. Employees could change their company's curated store and read company wallet stats. Those endpoints are now client-admin only.
10. The full role, permission and permission-matrix catalog was readable by every user. It is now platform admins only.
11. `GET /admin/users/template` was anonymous. It now requires login.
12. A super admin could delete or deactivate their own account. This happened during testing and locked the account out; it was restored. Self-delete and self-deactivate are now blocked.
13. Admin accounts could be created with weak passwords. Password complexity is now enforced.
14. **Root cause of most "admin screen gives 403" reports:**
    - 44 permission codes used by routes (blogs, banners, case studies, catalogues, leads, settings, themes, dashboard, orders…) did not exist in the database.
    - The demo platform admin and client admin had no roles, so only the super admin could use the admin panels.
    - Fixed by the new `scripts/sync_permissions.py`, which creates the missing codes and grants them to PLATFORM_ADMIN. `seed_profiles.py` now assigns default roles.
15. Lead capture was meant to be a public form but required login. It is now public.
16. `ADMIN` users were blocked from the enquiries screens, because the code checked `is_superuser`.
17. Super admins were blocked from wallet top-up approvals and employee wallet history.

## Broken flows / 500 errors (fixed)

| Area | Bug | Fix |
|---|---|---|
| Orders | Ship, deliver, complete, approve/reject customization and request clarification **always returned 500**: the routes passed argument names the services don't accept. | `app/orders/routes_admin.py` |
| All domains | Every business-rule error (not found, invalid state, insufficient stock, tenant violation, lock timeout) became a 500. | New handler in `app/core/exception_handlers.py` maps them to 404/409/403/503/400 |
| Orders | Cancelling an unknown order reported "cancellation not allowed". | `fulfillment_service.py` |
| CMS content | Editing content **always returned 500**: a field named `content` collided with a parameter. The version history endpoint also returned 500. | `content_service.py`, `content_routes.py` |
| Leads | Every enquiry call returned 500 (wrong Postgres enum name). Lead to customer conversion returned 500 (`company_name` field doesn't exist). | `cms/models.py`, `lead_service.py` |
| Leads | `GET /admin/leads/enquiries` was unreachable (422), because `/{lead_id}` was declared first. | Route moved |
| Case studies, catalogues | Bulk delete and bulk status were unreachable (422), shadowed by `/{id}` routes. | Routes reordered |
| Catalogues | An unknown category returned 500, and unknown theme ids were silently dropped. A PNG was accepted as the catalogue PDF. | 404s added; PDF signature checked |
| Themes | Theme lists returned 500 for client admins: the code used `user.profile`, which didn't exist. | `User.profile` property added; vendor profile eager-loaded |
| Uploads | A corrupt or fake image returned 500. Base64 decoding was lenient. | Image validated with Pillow; returns 400 |
| Media library | Folder name was wrong (`IMAGEs`), the file extension was dropped, and dimensions were missing. | `cms/media_service.py` |
| Categories, blogs, banners | Names and titles of only spaces (`"   "`) were accepted. | Whitespace stripped, min length enforced |
| Employees | Bulk CSV upload: unknown client returned 500; any file type was accepted; a non-UTF-8 file returned 500. | 404 / `.csv` only / 400 |
| Exports | Product export returned 500 (a tenant filter on a column that doesn't exist). | `search/models.py` |
| Curation | Unknown product ids returned 500. | Now 400 |
| Wallets | An employee onboarded without a wallet got 500 on allocate and voucher redeem, and 404 on their own balance. | Wallet created on first use |
| Wallets | Bulk allocation with an empty list, or with no valid employees, returned 200 and did nothing. | Now 422 / 400 |
| Vendors | Duplicate, unreachable `upload-logo` route. | Removed |

## Follow-up changes (15 Dec)

1. **Client management and product requests now follow RBAC.** They used to be super-admin only.
   - Clients: list, view and stats need `VENDOR:READ`; create `VENDOR:CREATE`; edit and logo `VENDOR:UPDATE`; suspend and activate `VENDOR:SUSPEND`; approve and reject applications `VENDOR:APPROVE`. Vendor tasks and analytics need `VENDOR:READ`.
   - Product requests: new codes `PRODUCT_REQUEST:READ` and `PRODUCT_REQUEST:UPDATE`, granted to PLATFORM_ADMIN by `scripts/sync_permissions.py`.
   - These routes also require a platform account (new `PlatformPermissionChecker`). The client-admin role holds `VENDOR:UPDATE` for its own profile, so the permission code alone would have let a client admin edit other clients.
   - Tests: a platform admin runs the full client lifecycle, an admin with no role gets 403 on every one of these routes, and a client admin gets 403.
2. **Doubled URL prefixes removed** in the backend and in the frontend API clients (`bannerAdminApi`, `cmsAdminApi`, `blogPublicApi`, `productMultiStepApi`). The old paths now return 404.

   | Old | New |
   |---|---|
   | `/public/public/blogs/` | `/public/blogs/` |
   | `/admin/admin/banners/...` | `/admin/banners/...` |
   | `/admin/admin/case-studies/...` | `/admin/case-studies/...` |
   | `/admin/products/products` | `/admin/products/` |
   | `/admin/orders/orders/{id}/clarify-customization` | `/admin/orders/{id}/clarify-customization` |

   The frontend type-checks clean. `app/openapi.json` and `app/src/docs/openapi.json` are regenerated.
3. **Access is now checked before the request body is validated, on every endpoint.**
   - `require_permission`, `require_any_permission` and `require_all_permissions` (121 routes) now register a FastAPI dependency, which FastAPI runs before validating the body. Existing route code is unchanged.
   - Routes that checked the account type inside the handler use a new `require_user_types(...)` route dependency: 14 wallet routes, theme editing, exports, bulk import and the admin's own profile.
   - Callers without access now get 403 instead of a 422 describing the fields. The access matrix now **fails** on any 422/400 to a forbidden caller, so this can't silently regress.
4. Two more bugs found and fixed along the way:
   - **Any signed-in user could read any bulk import** (`GET /admin/bulk-imports/{id}`, which holds employee rows). It is now limited to platform admins and the importing client.
   - **Uploaded employee CSVs were never deleted.** They stayed in `api/tmp/bulk_uploads/` (not git-ignored) under the client-supplied file name. They are now stored under a random name and deleted after processing, and `tmp/` is git-ignored.

## Cross-check (16 Dec)

| Check | Result |
|---|---|
| Every frontend API call matched against the live backend routes | 233 of 234 matched; 1 broken call found and fixed (below) |
| Existing backend unit tests | 62 / 62 pass |
| Frontend type check (`tsc --noEmit`) | clean |
| Headless browser: log in as each role through the real login page, open every screen (57 pages: public, customer, employee, client admin, admin, super admin) | no crashes, no JS exceptions, no failing API calls after the fixes below. Only external images and fonts failed, because the test machine is offline |
| Full E2E API suite | 1,019 passed, 0 failed, 0 server errors |

Bugs found by the cross-check (all pre-existing, now fixed):

1. **The employee invite link could never be completed.** `SetupPassword.tsx` posted to `/api/v1/users/employees/setup-password`, which does not exist. The real route is `/api/v1/admin/users/employees/setup-password`. New employees could not set their password.
2. **Admin › Voucher Transactions returned 403 for every admin.** The page reused the employee-only transactions endpoint and the client-admin-only tracker endpoint. Both are now role-aware:
   - employee: own wallet
   - client admin: own company
   - platform admin: all clients, or one with `?vendor_id=`
3. **The tracker reported a voucher count as points.** `total_redeemed` was a count of voucher codes, but both the client-admin Voucher Tracker and the admin page show it as points, so the client's utilisation % was wrong. `total_issued`, `remaining` and `active_employees`, which those screens expect, were never returned (the response model dropped them). Metrics now come from the employee wallet ledger:
   - points issued
   - points spent on orders, net of refunds
   - balance remaining
   - active employees

   The voucher counts are kept as `total_generated`, `vouchers_redeemed`, `usage_rate` and `expiring_soon_count`.
4. The transactions response is `{transactions: [...]}` with ledger field names, while the screens expected an array of `WalletTransaction`. `walletAdminApi.getTransactions` now maps it.

Minor, not changed: the admin and client-admin login form trims the password, so a password with leading or trailing spaces can't be used.

## Open items

1. Export job endpoints (`/admin/exports/jobs`) are stubs that always return an empty list or "pending".
2. Deleting a category or subcategory is a soft delete, indistinguishable from deactivating it.
3. Bulk point allocation is not atomic per employee. A database error part-way through can leave the batch half-applied.
4. Some customer actions live under `/admin` (raise a dispute, add evidence, answer a customization clarification, build a kit, add a lead enquiry). They check ownership, but moving them under `/customer` would make the API easier to read.
5. `/health` reports "degraded" locally only because Cloudinary isn't configured.
6. Test credits, allocations and bulk-import history remain on the demo client (Acme). These records are history by design, so cleanup leaves them alone.

## Rerun

```bash
docker exec -w /app biggift_app python -m scripts.sync_permissions --check     # 0 missing expected
docker exec -w /app biggift_app python -m pytest tests/e2e -q -o addopts=""    # ~3.5 min
docker exec -w /app biggift_app python -m tests.e2e.cleanup_e2e --apply --orphans
```

- Per-test results: `reports/e2e/report.md` and `results.json`, regenerated each run.
- Suite: `tests/e2e/`:

  | File | Covers |
  |---|---|
  | `test_00_auth` | Login |
  | `test_01_access_matrix` | Role access, generated from OpenAPI |
  | `test_02_rbac_integrity` | Permissions and roles |
  | `test_10_categories` | Categories |
  | `test_11_products` | Product wizard |
  | `test_20_content` | Blogs, banners, case studies, catalogues |
  | `test_30_admin_ops` | Themes, CMS, media, clients, users, roles, leads, orders, exports |
  | `test_40_client_admin` | Client admin: profile, curation, product requests, wallet, vouchers, employees |

- DB backups from before testing are in `api/backups/`.
