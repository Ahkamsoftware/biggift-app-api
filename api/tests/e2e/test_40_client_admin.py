"""Client admin (vendor) flows: profile, curation, product requests, wallet & vouchers, employees, isolation."""
from decimal import Decimal
import pytest
from .conftest import ACCOUNTS, expect, body, items, uid, png_bytes

pytestmark = pytest.mark.module("client-admin")


def num(v):
    try:
        return Decimal(str(v))
    except Exception:
        return Decimal(0)


def vendor_balance(api):
    b = body(expect(api.get("/vendor/wallet/vendor/balance", as_="vendor"), 200))
    return num(b.get("balance") if isinstance(b, dict) else b)


@pytest.fixture(scope="module")
def vendor_id(vendor_info):
    return vendor_info.get("vendor_id") or (vendor_info.get("vendor") or {}).get("id") or vendor_info.get("id")


@pytest.fixture(scope="module")
def employee_me(api):
    return body(expect(api.get("/customer/profile/me", as_="employee"), 200))


@pytest.fixture(scope="module")
def employee_user_id(employee_me):
    return employee_me.get("user_id") or (employee_me.get("user") or {}).get("id")


@pytest.fixture(scope="module")
def employee_profile_id(employee_me):
    """The wallet history route is keyed by EmployeeProfile.id, not the user id."""
    return employee_me.get("id")


# ----------------------------------------------------------------- Profile
@pytest.mark.positive
def test_vendor_info_profile_stats(api):
    """Client admin sees own info, profile and stats"""
    for p in ("/vendor/me/info", "/vendor/me/profile", "/vendor/me/stats"):
        expect(api.get(p, as_="vendor"), 200)


@pytest.mark.positive
def test_vendor_profile_update(api):
    """Client admin updates own company profile"""
    expect(api.patch("/vendor/me", as_="vendor", json={"industry": "Technology", "contact_phone": "+919876543210",
                                                       "low_stock_notification": True}), 200)


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{"wallet_threshold_limit": -1}, {"website": "javascript:alert(1)"},
                                     {"contact_phone": "x" * 100}])
def test_vendor_profile_update_validation(api, payload):
    """Profile update rejects negative threshold, script URL, over-long phone"""
    r = api.patch("/vendor/me", as_="vendor", json=payload)
    assert 400 <= r.status_code < 500, f"{payload} → {r.status_code} {r.text[:200]}"


# ---------------------------------------------------------------- Curation
@pytest.mark.positive
def test_curation_add_list_remove(api, published_product_id):
    """Client admin curates a product for their store, then removes it"""
    expect(api.post("/vendor/me/curation", as_="vendor", json={"product_ids": [published_product_id]}), 200, 201)
    lst = expect(api.get("/vendor/me/curation", as_="vendor"), 200)
    assert str(published_product_id) in lst.text
    expect(api.delete(f"/vendor/me/curation/{published_product_id}", as_="vendor"), 200, 204)
    expect(api.post("/vendor/me/curation", as_="vendor", json={"product_ids": [published_product_id]}), 200, 201)  # restore


@pytest.mark.negative
@pytest.mark.parametrize("ids", [[999999], [], [-1]])
def test_curation_bad_ids(api, ids):
    """Curating unknown / empty / negative product ids is refused"""
    r = api.post("/vendor/me/curation", as_="vendor", json={"product_ids": ids})
    assert 400 <= r.status_code < 500, f"{ids} → {r.status_code} {r.text[:200]}"


@pytest.mark.edge
def test_curation_duplicate_is_idempotent(api, published_product_id):
    """Curating the same product twice does not error or duplicate"""
    for _ in range(2):
        r = api.post("/vendor/me/curation", as_="vendor", json={"product_ids": [published_product_id]})
        assert r.status_code < 500, r.text[:200]
    lst = api.get("/vendor/me/curation", as_="vendor").text
    assert lst.count(f'"id":{published_product_id},') + lst.count(f'"product_id":{published_product_id}') <= 2


@pytest.mark.positive
def test_catalog_browse(api):
    """Employee browses their company's curated catalogue"""
    expect(api.get("/vendor/catalog/browse", as_="employee"), 200)


@pytest.mark.security
def test_employee_cannot_curate(api, published_product_id):
    """An employee cannot change the company's curated store"""
    expect(api.post("/vendor/me/curation", as_="employee", json={"product_ids": [published_product_id]}), 401, 403)
    expect(api.delete(f"/vendor/me/curation/{published_product_id}", as_="employee"), 401, 403)


# ----------------------------------------------------------- Product requests
@pytest.mark.positive
def test_product_request_round_trip(api):
    """Client requests a new product → admin sees it → admin approves → client sees status"""
    r = expect(api.post("/vendor/product-requests/", as_="vendor", json={
        "product_name": uid("E2E-Request"), "description": "Branded bamboo bottles, 500 units", "expected_price": 350}), 200, 201)
    rid = body(r).get("id")
    expect(api.get(f"/vendor/product-requests/{rid}", as_="vendor"), 200)
    # Reviewed by a platform admin whose role grants PRODUCT_REQUEST:READ/UPDATE.
    assert str(rid) in expect(api.get("/admin/product-requests/", as_="admin"), 200).text
    expect(api.patch(f"/admin/product-requests/{rid}/status", as_="admin",
                     json={"status": "APPROVED", "admin_comments": "ok"}), 200)
    assert body(api.get(f"/vendor/product-requests/{rid}", as_="vendor")).get("status") == "APPROVED"


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{}, {"product_name": "x"}, {"product_name": "", "description": "d"},
                                     {"product_name": "x", "description": "d", "expected_price": -5}])
def test_product_request_validation(api, payload):
    """Product request validates name, description and price"""
    r = api.post("/vendor/product-requests/", as_="vendor", json=payload)
    assert 400 <= r.status_code < 500, f"{payload} → {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_product_request_bad_status(api):
    """Admin cannot set an unknown request status"""
    expect(api.patch("/admin/product-requests/999999/status", as_="admin", json={"status": "MAYBE"}), 404, 422)


# ------------------------------------------------------------------ Wallet
@pytest.mark.security
def test_client_cannot_mint_wallet_balance(api):
    """Client admin cannot credit their own wallet via /purchase with a made-up payment reference"""
    before = vendor_balance(api)
    r = api.post("/vendor/wallet/purchase", as_="vendor", headers={"X-Idempotency-Key": uid("idem")},
                 json={"amount": 1000000, "payment_reference": uid("fake")})
    assert r.status_code == 403, f"client minted balance: {r.status_code} {r.text[:200]}"
    assert vendor_balance(api) == before


@pytest.mark.security
def test_client_cannot_admin_credit(api, vendor_id):
    """Client admin cannot use the admin direct-credit endpoint"""
    expect(api.post("/vendor/wallet/admin/credit", as_="vendor", json={"vendor_id": vendor_id, "amount": 100}), 403)


@pytest.mark.positive
def test_admin_credit_then_allocate_to_employee(api, vendor_id, employee_user_id):
    """Admin credits client wallet → client allocates points to an employee → balances move"""
    before = vendor_balance(api)
    expect(api.post("/vendor/wallet/admin/credit", as_="superadmin", json={
        "vendor_id": vendor_id, "amount": 500, "reference": uid("E2E-credit"), "notes": "e2e"}), 200, 201)
    assert vendor_balance(api) == before + 500
    emp_before = num((body(api.get("/vendor/wallet/balance", as_="employee")) or {}).get("available_balance"))
    expect(api.post("/vendor/wallet/vendor/allocate", as_="vendor", json={
        "employee_user_id": employee_user_id, "amount": 100, "notes": "e2e"}), 200, 201)
    assert vendor_balance(api) == before + 400
    emp_after = num((body(api.get("/vendor/wallet/balance", as_="employee")) or {}).get("available_balance"))
    assert emp_after == emp_before + 100, f"employee balance {emp_before} → {emp_after}"
    expect(api.get("/vendor/wallet/transactions", as_="employee"), 200)


@pytest.mark.negative
@pytest.mark.parametrize("amount", [0, -50, "abc"])
def test_allocate_invalid_amount(api, employee_user_id, amount):
    """Allocation with zero / negative / non-numeric amount is refused"""
    r = api.post("/vendor/wallet/vendor/allocate", as_="vendor", json={"employee_user_id": employee_user_id, "amount": amount})
    assert 400 <= r.status_code < 500, f"{amount} → {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_allocate_more_than_balance(api, employee_user_id):
    """Allocating more than the wallet holds is refused and nothing moves"""
    before = vendor_balance(api)
    r = api.post("/vendor/wallet/vendor/allocate", as_="vendor", json={"employee_user_id": employee_user_id,
                                                                       "amount": float(before) + 1_000_000})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"
    assert vendor_balance(api) == before


@pytest.mark.security
def test_allocate_to_user_outside_client(api):
    """Client admin cannot allocate points to a user who is not their employee"""
    cust = body(api.get("/customer/profile/me", as_="customer"))
    cust_id = (cust or {}).get("user_id") or ((cust or {}).get("user") or {}).get("id") or (cust or {}).get("id")
    before = vendor_balance(api)
    r = api.post("/vendor/wallet/vendor/allocate", as_="vendor", json={"employee_user_id": cust_id, "amount": 1})
    assert 400 <= r.status_code < 500, f"allocated to outsider: {r.status_code} {r.text[:200]}"
    assert vendor_balance(api) == before


@pytest.mark.positive
def test_bulk_allocate(api, employee_user_id):
    """Bulk allocation to employees"""
    if vendor_balance(api) < 2:
        api.post("/vendor/wallet/admin/credit", as_="superadmin", json={"vendor_id": 1, "amount": 10, "reference": uid("E2E")})
    expect(api.post("/vendor/wallet/vendor/bulk-allocate", as_="vendor", json={
        "employee_user_ids": [employee_user_id], "amount_per_employee": 1}), 200, 201)


@pytest.mark.edge
def test_bulk_allocate_empty_list(api):
    """Bulk allocation with no employees is refused"""
    r = api.post("/vendor/wallet/vendor/bulk-allocate", as_="vendor", json={"employee_user_ids": [], "amount_per_employee": 1})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_purchase_request_flow(api):
    """Client raises a top-up request → admin sees pending → admin approves"""
    r = expect(api.post("/vendor/wallet/requests", as_="vendor", json={"amount": 250, "payment_reference": uid("NEFT")}), 200, 201)
    rid = body(r).get("id") or (body(r).get("request") or {}).get("id")
    expect(api.get("/vendor/wallet/requests/me", as_="vendor"), 200)
    assert str(rid) in expect(api.get("/vendor/wallet/requests/pending", as_="admin"), 200).text
    expect(api.patch(f"/vendor/wallet/requests/{rid}/process", as_="admin", json={"status": "approved", "admin_notes": "e2e"}), 200)


@pytest.mark.negative
def test_purchase_request_negative_amount(api):
    """Top-up request with a negative amount is refused"""
    r = api.post("/vendor/wallet/requests", as_="vendor", json={"amount": -100})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_vouchers_generate_and_redeem_once(api):
    """Client generates a voucher → employee redeems it once → second redeem refused"""
    if vendor_balance(api) < 10:
        api.post("/vendor/wallet/admin/credit", as_="superadmin", json={"vendor_id": 1, "amount": 50, "reference": uid("E2E")})
    r = expect(api.post("/vendor/wallet/vouchers/generate", as_="vendor", json={"amount": 5, "count": 1}), 200, 201)
    import re
    codes = re.findall(r'"code"\s*:\s*"([^"]+)"', r.text)
    assert codes, r.text[:300]
    expect(api.post("/vendor/wallet/vouchers/redeem", as_="employee", json={"code": codes[0]}), 200, 201)
    second = api.post("/vendor/wallet/vouchers/redeem", as_="employee", json={"code": codes[0]})
    assert 400 <= second.status_code < 500, f"voucher redeemed twice: {second.status_code}"


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{"amount": 0, "count": 1}, {"amount": 5, "count": 0}, {"amount": -5, "count": 1},
                                     {"amount": 5, "count": 100000}])
def test_voucher_generate_validation(api, payload):
    """Voucher generation rejects zero/negative amounts and absurd counts"""
    r = api.post("/vendor/wallet/vouchers/generate", as_="vendor", json=payload)
    assert 400 <= r.status_code < 500, f"{payload} → {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_redeem_unknown_voucher(api):
    """Redeeming a made-up voucher code is refused"""
    r = api.post("/vendor/wallet/vouchers/redeem", as_="employee", json={"code": "NOPE-" + uid("x")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_wallet_tracker_and_employee_history(api, employee_profile_id):
    """Client wallet tracker metrics and an employee's history"""
    expect(api.get("/vendor/wallet/tracker/metrics", as_="vendor"), 200)
    expect(api.get(f"/vendor/wallet/vendors/employees/{employee_profile_id}/history", as_="vendor"), 200)


@pytest.mark.security
def test_employee_history_other_tenant(api):
    """Client admin cannot read the history of an employee outside their organisation"""
    expect(api.get("/vendor/wallet/vendors/employees/999999/history", as_="vendor"), 403, 404)


# --------------------------------------------------------------- Employees
@pytest.mark.positive
def test_client_admin_manages_own_employees(api):
    """Client admin creates an employee (vendor_id from their session) and lists them"""
    email = f"{uid('e2e-staff').lower()}@example.com"
    r = expect(api.post("/admin/users/employees", as_="vendor", json={
        "email": email, "full_name": "E2E Staff", "vendor_id": 999999, "department": "Ops", "send_test_mail": False}), 200, 201)
    assert str(999999) not in r.text.split('"vendor_id"')[1][:12] if '"vendor_id"' in r.text else True, \
        "vendor_id from the body should be ignored for client admins"
    assert email in expect(api.get("/admin/users/employees", as_="vendor"), 200).text


@pytest.mark.negative
def test_client_admin_duplicate_employee(api):
    """Creating an employee with an existing email is refused"""
    _, email, _ = ACCOUNTS["employee"]
    r = api.post("/admin/users/employees", as_="vendor", json={"email": email, "full_name": "Dup", "vendor_id": 1})
    assert r.status_code in (400, 409, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.security
def test_client_admin_cannot_see_platform_users(api):
    """Client admin cannot list platform users or another client"""
    expect(api.get("/admin/users", as_="vendor"), 401, 403)
    expect(api.get("/admin/vendors/", as_="vendor"), 401, 403)


@pytest.mark.security
def test_client_admin_cannot_view_other_tenant_orders(api):
    """Client admin gets 404/403 for an order id that is not theirs"""
    expect(api.get("/vendor/orders/999999", as_="vendor"), 403, 404)


@pytest.mark.positive
def test_client_orders_list(api):
    """Client admin order list loads"""
    expect(api.get("/vendor/orders", as_="vendor"), 200)


# --------------------------------------------------------------- Employee
@pytest.mark.positive
def test_employee_reads_company_info(api):
    """Employees may read their company's public info (branding for their store) — by design"""
    expect(api.get("/vendor/me/info", as_="employee"), 200)


@pytest.mark.security
@pytest.mark.parametrize("path", ["/vendor/me/stats", "/vendor/wallet/vendor/balance", "/admin/users/employees",
                                  "/vendor/wallet/tracker/metrics"])
def test_employee_cannot_use_client_admin_area(api, path):
    """An employee cannot open client-admin endpoints"""
    expect(api.get(path, as_="employee"), 401, 403)


# ------------------------------------------------------------- Bulk imports
@pytest.mark.security
def test_bulk_import_status_is_company_scoped(api):
    """A client admin's import can be read by them, and by nobody outside the company (404)"""
    email = f"{uid('e2e-import').lower()}@example.com"
    csv = f"full_name,email,employee_id,department\nE2E Import,{email},E2E-1,QA\n".encode()
    r = expect(api.post("/admin/bulk-imports/employees/upload", as_="vendor",
                        files={"file": ("e2e.csv", csv, "text/csv")}), 200, 202)
    import_id = body(r)["id"]
    expect(api.get(f"/admin/bulk-imports/{import_id}", as_="vendor"), 200)
    expect(api.get(f"/admin/bulk-imports/{import_id}", as_="admin"), 200)
    for role in ("customer", "employee"):
        expect(api.get(f"/admin/bulk-imports/{import_id}", as_=role), 404)


# ------------------------------------------------- Wallet reporting by role
METRIC_FIELDS = {"total_issued", "total_redeemed", "remaining", "active_employees",
                 "total_generated", "vouchers_redeemed", "usage_rate", "expiring_soon_count"}


@pytest.mark.positive
@pytest.mark.parametrize("role", ["admin", "superadmin", "vendor"])
def test_tracker_metrics_by_role(api, role):
    """Platform admins (all clients) and client admins (own company) get points + voucher metrics"""
    m = body(expect(api.get("/vendor/wallet/tracker/metrics", as_=role), 200))
    assert METRIC_FIELDS <= set(m), f"missing {METRIC_FIELDS - set(m)}"
    assert num(m["remaining"]) >= 0 and num(m["total_issued"]) >= 0 and m["active_employees"] >= 0


@pytest.mark.positive
def test_platform_metrics_cover_client_metrics(api, vendor_id):
    """Platform-wide totals are at least the single client's totals; ?vendor_id narrows to that client"""
    allm = body(expect(api.get("/vendor/wallet/tracker/metrics", as_="admin"), 200))
    one = body(expect(api.get("/vendor/wallet/tracker/metrics", as_="admin", params={"vendor_id": vendor_id}), 200))
    own = body(expect(api.get("/vendor/wallet/tracker/metrics", as_="vendor"), 200))
    assert num(allm["total_issued"]) >= num(one["total_issued"])
    assert num(one["total_issued"]) == num(own["total_issued"]) and one["active_employees"] == own["active_employees"]


@pytest.mark.security
@pytest.mark.parametrize("role", ["customer", "employee"])
def test_tracker_metrics_forbidden(api, role):
    """Customers and employees cannot read company wallet metrics"""
    expect(api.get("/vendor/wallet/tracker/metrics", as_=role), 403)


@pytest.mark.positive
def test_transactions_scoped_by_role(api, vendor_id, employee_profile_id):
    """Employee sees only their wallet; client admin only their company; platform admin can filter by client"""
    emp = body(expect(api.get("/vendor/wallet/transactions", as_="employee"), 200))["transactions"]
    assert all(t["employee_id"] == employee_profile_id for t in emp)
    ven = body(expect(api.get("/vendor/wallet/transactions", as_="vendor"), 200))["transactions"]
    assert ven and all(t["vendor_id"] == vendor_id for t in ven)
    adm = body(expect(api.get("/vendor/wallet/transactions", as_="admin", params={"vendor_id": vendor_id}), 200))["transactions"]
    assert adm and all(t["vendor_id"] == vendor_id for t in adm)
    expect(api.get("/vendor/wallet/transactions", as_="admin"), 200)


@pytest.mark.security
def test_transactions_forbidden_for_customer(api):
    """A customer has no wallet ledger to read"""
    expect(api.get("/vendor/wallet/transactions", as_="customer"), 403)


@pytest.mark.security
def test_client_admin_cannot_widen_transaction_scope(api, vendor_id):
    """?vendor_id is ignored for client admins: they never see another client's ledger"""
    rows = body(expect(api.get("/vendor/wallet/transactions", as_="vendor", params={"vendor_id": 999999}), 200))["transactions"]
    assert all(t["vendor_id"] == vendor_id for t in rows)
    m = body(expect(api.get("/vendor/wallet/tracker/metrics", as_="vendor", params={"vendor_id": 999999}), 200))
    assert m["vendor_id"] == vendor_id
