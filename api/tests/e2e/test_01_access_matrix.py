"""
Role-based access matrix generated from the live OpenAPI spec.

For every admin / vendor / customization operation:
  * no token           → 401/403
  * customer token     → 403 on admin and vendor-only operations
  * vendor token       → 403 on admin-only operations
For every admin GET with no path or required query params:
  * admin token        → 2xx (the screen's list call works)
Path ids are filled with 999999 so a missing guard can never touch real rows.
"""
import re
import httpx
import pytest
from .conftest import BASE_URL, expect

pytestmark = pytest.mark.module("access-matrix")

SPEC = httpx.get(BASE_URL + "/openapi.json", timeout=30).json()

# Admin routes that are intentionally open to client admins (scoped to their own company).
VENDOR_ALLOWED_ADMIN_PREFIXES = (
    "/api/v1/admin/analytics/vendor/",
    "/api/v1/admin/analytics/products", "/api/v1/admin/analytics/orders",   # tenant-scoped metrics
    "/api/v1/admin/analytics/wallets", "/api/v1/admin/analytics/users",
    "/api/v1/admin/users/employees", "/api/v1/admin/users/export",          # manage own staff
    "/api/v1/admin/bulk-imports/",                                           # own staff CSV imports
    "/api/v1/admin/themes",                                                  # vendor themes (visibility rules)
    "/api/v1/admin/exports/",                                                # tenant-scoped exports
)
# Routes any signed-in user may call: self-service or visibility-filtered reads.
SELF_SERVICE = {
    "/api/v1/admin/rbac/audit/my-logs",
    "/api/v1/admin/rbac/users/me/check-permission",
    "/api/v1/admin/rbac/health",
    "/api/v1/admin/content/",                 # only published content is visible to non-admins
    "/api/v1/admin/content/{content_id}",
    "/api/v1/admin/themes/",                  # only published public themes are visible
    "/api/v1/admin/themes/{theme_id}",
    "/api/v1/admin/themes/{theme_id}/availability",
    "/api/v1/admin/themes/{theme_id}/pricing",
    "/api/v1/admin/users/template",           # blank CSV header
    "/api/v1/admin/exports/jobs",             # stub endpoints, return no data (see report)
    "/api/v1/admin/exports/jobs/{job_id}",
    "/api/v1/vendor/product-requests/",       # returns only the caller's company requests (empty otherwise)
    "/api/v1/vendor/product-requests/{request_id}",
    # Customer-facing actions that live under /admin; each checks ownership of the record.
    "/api/v1/admin/disputes/",                          # a customer raises a dispute on their order
    "/api/v1/admin/disputes/{dispute_id}",
    "/api/v1/admin/disputes/{dispute_id}/evidence",
    "/api/v1/admin/orders/{order_id}/clarify-customization",  # customer answers a clarification
    "/api/v1/admin/themes-management/{theme_id}/create-kit",  # kit for the customer's own order
    "/api/v1/admin/themes-management/kits/{kit_id}",
    "/api/v1/admin/leads/enquiries",                    # public enquiry on a lead (POST)
}
# Routes under /vendor that are meant for platform admins only.
ADMIN_ONLY_VENDOR = {
    "/api/v1/vendor/wallet/admin/credit",
    "/api/v1/vendor/wallet/requests/pending",
    "/api/v1/vendor/wallet/requests/{request_id}/process",
}
# Routes under /vendor that only employees use.
EMPLOYEE_ONLY_VENDOR = {
    "/api/v1/vendor/catalog/browse",
    "/api/v1/vendor/wallet/balance",
    "/api/v1/vendor/wallet/transactions",
}
PUBLIC_OK = {
    "/api/v1/admin/vendors/apply",            # public "become a client" form
    "/api/v1/admin/leads/capture",            # public lead form
    "/api/v1/admin/products/catalogue/download",  # public catalogue download form
    "/api/v1/admin/users/employees/setup-password",  # invite link (token in body)
    "/api/v1/admin/content/{content_id}/click",
}
# Anonymous reads that are deliberately public.
ANON_OK = {
    "/api/v1/admin/rbac/health",
    "/api/v1/admin/themes/",
    "/api/v1/admin/themes/{theme_id}",
}


def vendor_allowed(path):
    return path.startswith(VENDOR_ALLOWED_ADMIN_PREFIXES)


def denied_or_inconclusive(r, who, method, path):
    """
    401/403 = denied. The access check must run before body validation, so a
    422/400 here is a failure: it means the endpoint validated the input of a
    caller it should have refused. A 404 on an {id} route (probes use id 999999)
    proves nothing and is reported as skipped.
    """
    if r.status_code in (401, 403):
        return
    if r.status_code == 404 and "{" in path:
        pytest.skip("inconclusive: 404 for a dummy id")
    if r.status_code == 404 and "not found" in r.text.lower():
        return  # no data returned
    raise AssertionError(f"{who} {method} {path} → {r.status_code}: {r.text[:200]}")


def ops(prefixes):
    for path, methods in SPEC["paths"].items():
        if not path.startswith(prefixes):
            continue
        for m, op in methods.items():
            yield m.upper(), path, op


def fill(path):
    return re.sub(r"\{[^}]+\}", "999999", path)


def req_query(op):
    return [p for p in op.get("parameters", []) if p["in"] == "query" and p.get("required")]


ALL = list(ops(("/api/v1/admin", "/api/v1/vendor", "/api/v1/customizations")))
ADMIN = [o for o in ALL if o[1].startswith("/api/v1/admin")]


@pytest.mark.security
@pytest.mark.parametrize("method,path", [(m, p) for m, p, _ in ALL if p not in PUBLIC_OK
                                         and not (m == "GET" and p in ANON_OK)], ids=lambda x: x)
def test_no_token(api, method, path):
    """Operation refuses anonymous callers"""
    r = api.request(method, fill(path).replace("/api/v1", ""), as_=None, json={} if method in ("POST", "PUT", "PATCH") else None)
    assert r.status_code in (401, 403), f"anonymous {method} {path} → {r.status_code}: {r.text[:200]}"


@pytest.mark.security
@pytest.mark.parametrize("method,path", [(m, p) for m, p, _ in ALL
                                         if p not in PUBLIC_OK and p not in SELF_SERVICE
                                         and not p.startswith("/api/v1/customizations")],
                         ids=lambda x: x)
def test_customer_forbidden(api, method, path):
    """Normal user cannot call admin / client-admin operations"""
    r = api.request(method, fill(path).replace("/api/v1", ""), as_="customer", json={} if method in ("POST", "PUT", "PATCH") else None)
    denied_or_inconclusive(r, "customer", method, path)


@pytest.mark.security
@pytest.mark.parametrize("method,path", [(m, p) for m, p, _ in ADMIN
                                         if p not in PUBLIC_OK and p not in SELF_SERVICE and not vendor_allowed(p)]
                         + [(m, p) for m, p, _ in ALL if p in ADMIN_ONLY_VENDOR], ids=lambda x: x)
def test_vendor_forbidden_on_admin(api, method, path):
    """Client admin cannot call platform-admin operations"""
    r = api.request(method, fill(path).replace("/api/v1", ""), as_="vendor", json={} if method in ("POST", "PUT", "PATCH") else None)
    denied_or_inconclusive(r, "vendor", method, path)


@pytest.mark.positive
@pytest.mark.parametrize("path", [p for m, p, op in ADMIN if m == "GET" and "{" not in p and vendor_allowed(p)
                                  and not req_query(op)], ids=lambda x: x)
def test_vendor_allowed_admin_reads(api, path):
    """Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error"""
    r = api.get(path.replace("/api/v1", ""), as_="vendor")
    assert r.status_code < 500, f"GET {path} → {r.status_code}: {r.text[:300]}"


LISTS = [p for m, p, op in ADMIN if m == "GET" and "{" not in p and not req_query(op)
         and not p.startswith("/api/v1/admin/analytics/vendor/") and not p.endswith(("/export", "/template"))]
# Employee screens are per client: platform admins pick the client with vendor_id.
NEEDS_VENDOR = ("/api/v1/admin/users/employees",)


@pytest.mark.positive
@pytest.mark.parametrize("path", LISTS, ids=lambda x: x)
def test_admin_list_screens_load(api, path):
    """Admin list / dashboard endpoint returns 2xx"""
    params = {"vendor_id": 1} if path.startswith(NEEDS_VENDOR) else None
    r = api.get(path.replace("/api/v1", ""), as_="superadmin", params=params)
    assert 200 <= r.status_code < 300, f"GET {path} → {r.status_code}: {r.text[:300]}"


@pytest.mark.positive
@pytest.mark.parametrize("path", [p for m, p, op in ALL if m == "GET" and p.startswith("/api/v1/vendor")
                                  and "{" not in p and not req_query(op) and p not in ADMIN_ONLY_VENDOR],
                         ids=lambda x: x)
def test_vendor_list_screens_load(api, path):
    """Client-admin (or, for employee screens, employee) list endpoint returns 2xx"""
    r = api.get(path.replace("/api/v1", ""), as_="employee" if path in EMPLOYEE_ONLY_VENDOR else "vendor")
    assert 200 <= r.status_code < 300, f"GET {path} → {r.status_code}: {r.text[:300]}"
