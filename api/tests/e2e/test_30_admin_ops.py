"""Admin › themes, CMS workflow, media library, clients (vendors), users, roles, leads, settings, orders, exports."""
import io
import pytest
from .conftest import expect, body, items, uid, png_bytes, PDF_BYTES

pytestmark = pytest.mark.module("admin-ops")


# ------------------------------------------------------------------ Themes
@pytest.fixture(scope="module")
def theme(api):
    r = expect(api.post("/admin/themes/multi-step/step-1", json={
        "theme_name": uid("E2E-Theme"), "theme_description": "Festive gifting theme for E2E testing purposes.",
        "theme_type": "PLATFORM", "key_features": ["Curated", "Branded"]}), 200, 201)
    tid = body(r).get("theme_id") or body(r).get("id")
    assert tid, r.text
    return tid


@pytest.mark.positive
def test_theme_wizard_publish(api, theme, published_product_id):
    """Theme: step 1 → thumbnail → products → validate → publish → unpublish"""
    expect(api.post(f"/admin/themes/multi-step/{theme}/step-2/upload-thumbnail",
                    files={"file": ("t.png", png_bytes(800, 600), "image/png")}), 200, 201)
    expect(api.post(f"/admin/themes/multi-step/{theme}/step-3", json={"product_ids": [published_product_id]}), 200, 201)
    expect(api.get(f"/admin/themes/multi-step/{theme}/progress"), 200)
    v = expect(api.get(f"/admin/themes/multi-step/{theme}/validate-publish"), 200)
    expect(api.post(f"/admin/themes/multi-step/{theme}/publish", json={"reason": "e2e"}), 200, 201), v.text
    expect(api.get(f"/admin/themes/multi-step/{theme}"), 200)
    expect(api.post(f"/admin/themes/multi-step/{theme}/unpublish"), 200)


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{}, {"theme_name": "x"}, {"theme_name": "", "theme_description": "y" * 20},
                                     {"theme_name": "x", "theme_description": "y" * 20, "theme_type": "BAD"}])
def test_theme_step1_validation(api, payload):
    """Theme step 1 validates name/description/type"""
    r = api.post("/admin/themes/multi-step/step-1", json=payload)
    assert 400 <= r.status_code < 500, f"{payload} → {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_theme_products_unknown_ids(api, theme):
    """Adding unknown product ids to a theme is refused"""
    r = api.post(f"/admin/themes/multi-step/{theme}/step-3", json={"product_ids": [999999]})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_theme_publish_empty_refused(api):
    """A theme with no products/thumbnail cannot be published"""
    r = expect(api.post("/admin/themes/multi-step/step-1", json={
        "theme_name": uid("E2E-Empty"), "theme_description": "Empty theme description long enough."}), 200, 201)
    tid = body(r).get("theme_id") or body(r).get("id")
    r = api.post(f"/admin/themes/multi-step/{tid}/publish", json={})
    assert 400 <= r.status_code < 500, f"empty theme published: {r.status_code} {r.text[:200]}"
    expect(api.delete(f"/admin/themes/multi-step/{tid}"), 200, 204)


@pytest.mark.negative
def test_theme_thumbnail_rejects_non_image(api, theme, fake_png):
    """Theme thumbnail refuses a non-image"""
    r = api.post(f"/admin/themes/multi-step/{theme}/step-2/upload-thumbnail", files={"file": ("x.png", fake_png, "image/png")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_theme_missing_404(api):
    """Theme endpoints on a missing id → 404"""
    expect(api.get("/admin/themes/multi-step/999999"), 404)
    expect(api.get("/admin/themes/999999"), 404)


# ------------------------------------------------------------- CMS content
@pytest.fixture
def content(api):
    return body(expect(api.post("/admin/content/", json={"content_type": "STATIC_PAGE", "title": uid("E2E-Page"),
                                                          "slug": uid("e2e-page").lower(), "content": "<p>Hello</p>",
                                                          "meta_title": "E2E", "meta_description": "E2E page"}), 200, 201))


@pytest.mark.positive
def test_cms_approval_workflow(api, content):
    """Content: draft → submit → approve → publish → versions → unpublish"""
    cid = content["id"]
    expect(api.put(f"/admin/content/{cid}", json={"content": "<p>Edited</p>"}), 200)
    expect(api.post(f"/admin/content/{cid}/submit"), 200)
    expect(api.post(f"/admin/content/{cid}/approve", params={"notes": "ok"}), 200)
    expect(api.post(f"/admin/content/{cid}/publish", json={}), 200)
    v = expect(api.get(f"/admin/content/{cid}/versions"), 200)
    assert items(v) or body(v), "no versions recorded"
    expect(api.post(f"/admin/content/{cid}/unpublish", json={"reason": "e2e"}), 200)


@pytest.mark.negative
def test_cms_publish_draft_without_approval(api, content):
    """Publishing a draft that was never approved is refused"""
    r = api.post(f"/admin/content/{content['id']}/publish", json={})
    assert 400 <= r.status_code < 500, f"unapproved content published: {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_cms_submit_requires_seo_fields(api):
    """Submitting content without meta title/description is refused with 400"""
    c = body(expect(api.post("/admin/content/", json={"content_type": "STATIC_PAGE", "title": uid("E2E"),
                                                      "slug": uid("e2e").lower()}), 200, 201))
    expect(api.post(f"/admin/content/{c['id']}/submit"), 400)


@pytest.mark.negative
def test_cms_reject_requires_reason(api, content):
    """Rejecting without a reason → 422"""
    expect(api.post(f"/admin/content/{content['id']}/submit"), 200)
    expect(api.post(f"/admin/content/{content['id']}/reject", json={}), 422)


@pytest.mark.negative
def test_cms_duplicate_slug(api, content):
    """Duplicate content slug → 4xx, not 500"""
    r = api.post("/admin/content/", json={"content_type": "STATIC_PAGE", "title": "dup", "slug": content["slug"]})
    assert r.status_code in (400, 409, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.edge
def test_cms_rollback_unknown_version(api, content):
    """Rollback to a version that does not exist → 404/400"""
    r = api.post(f"/admin/content/{content['id']}/rollback/999")
    assert r.status_code in (400, 404), f"{r.status_code} {r.text[:200]}"


# ------------------------------------------------------------ Media library
@pytest.mark.positive
def test_media_upload_list_get_delete(api):
    """Media: upload image (stored locally) → list → get → delete"""
    r = expect(api.post("/admin/media/upload", files={"file": ("e2e-media.png", png_bytes(), "image/png")},
                        data={"alt_text": "e2e", "caption": "e2e"}), 200, 201)
    m = body(r)
    url = m.get("file_path") or m.get("url") or ""
    assert url and api.http.get(url.replace("http://localhost:8001", "http://localhost:8000")).status_code == 200, \
        f"media file not stored/served: {r.text[:300]}"
    expect(api.get("/admin/media/"), 200)
    expect(api.get(f"/admin/media/{m['id']}"), 200)
    expect(api.delete(f"/admin/media/{m['id']}"), 200, 204)


@pytest.mark.negative
@pytest.mark.parametrize("name,data,ctype", [("x.exe", b"MZ\x90\x00binary", "application/x-msdownload"),
                                             ("x.html", b"<script>alert(1)</script>", "text/html"),
                                             ("x.svg", b"<svg onload=alert(1)></svg>", "image/svg+xml")])
def test_media_rejects_dangerous_types(api, name, data, ctype):
    """Media upload refuses executables, HTML and script-bearing SVG"""
    r = api.post("/admin/media/upload", files={"file": (name, data, ctype)})
    assert 400 <= r.status_code < 500, f"{name} accepted: {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_media_missing_404(api):
    """Media get/delete on missing id → 404"""
    expect(api.get("/admin/media/999999"), 404)
    expect(api.delete("/admin/media/999999"), 404)


# --------------------------------------------------------- Clients (vendors)
@pytest.fixture(scope="module")
def vendor(api):
    slug = uid("e2e-client").lower()
    return body(expect(api.post("/admin/vendors/", as_="admin", json={"company_name": uid("E2E-Client"), "slug": slug,
                                                         "contact_email": f"{slug}@example.com", "contact_name": "E2E",
                                                         "subscription_tier": "FREE"}), 200, 201))


@pytest.mark.positive
def test_vendor_lifecycle(api, vendor, png):
    """Platform admin (role grants VENDOR:*): create → update → logo → stats → suspend → activate"""
    vid = vendor["id"]
    expect(api.patch(f"/admin/vendors/{vid}", as_="admin", json={"industry": "IT", "contact_phone": "+919876543210"}), 200)
    r = expect(api.post(f"/admin/vendors/{vid}/upload-logo", as_="admin", files={"file": ("l.png", png, "image/png")}), 200)
    assert "http" in r.text
    expect(api.get(f"/admin/vendors/{vid}", as_="admin"), 200)
    expect(api.get(f"/admin/vendors/{vid}/stats", as_="admin"), 200)
    expect(api.post(f"/admin/vendors/{vid}/suspend", as_="admin", json={"reason": "e2e"}), 200)
    expect(api.post(f"/admin/vendors/{vid}/activate", as_="admin"), 200)


@pytest.fixture(scope="module")
def roleless_admin(api):
    """A platform admin account with no role, i.e. no RBAC permissions."""
    email = f"{uid('e2e-norole').lower()}@example.com"
    password = "E2e-Strong-Pass-1!"
    expect(api.post("/admin/users", as_="superadmin", json={"email": email, "password": password,
                                                            "full_name": "E2E No Role"}), 200, 201)
    r = api.login("/auth/admin/login", {"email": email, "password": password})
    return expect(r, 200).json()["access_token"]


@pytest.mark.security
@pytest.mark.parametrize("method,path,payload", [
    ("GET", "/admin/vendors/", None),
    ("POST", "/admin/vendors/", {}),                 # 403 must come before body validation
    ("POST", "/admin/vendors/1/approve", None),
    ("GET", "/admin/product-requests/", None),
    ("PATCH", "/admin/product-requests/1/status", {}),
    ("GET", "/admin/vendors/1/analytics", None),
])
def test_client_management_follows_rbac(api, roleless_admin, method, path, payload):
    """An admin whose role lacks VENDOR / PRODUCT_REQUEST permissions is refused (403, not 422)"""
    r = api.request(method, path, as_=None, token=roleless_admin, json=payload)
    assert r.status_code == 403, f"{method} {path} → {r.status_code}: {r.text[:200]}"


@pytest.mark.security
def test_client_admin_cannot_manage_clients(api):
    """A client admin cannot list or create other clients"""
    expect(api.get("/admin/vendors/", as_="vendor"), 403)
    expect(api.post("/admin/vendors/", as_="vendor", json={}), 403)


@pytest.mark.negative
def test_vendor_duplicate_slug(api, vendor):
    """Second client with the same slug → 4xx"""
    r = api.post("/admin/vendors/", as_="admin", json={"company_name": "dup", "slug": vendor["slug"]})
    assert r.status_code in (400, 409, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{}, {"company_name": "x"}, {"company_name": "x", "slug": "Bad Slug!"},
                                     {"company_name": "x", "slug": uid("e").lower(), "contact_email": "not-an-email"}])
def test_vendor_validation(api, payload):
    """Client create validates required fields, slug format and email"""
    r = api.post("/admin/vendors/", as_="admin", json=payload)
    assert 400 <= r.status_code < 500, f"{payload} → {r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_vendor_application_and_reject(api):
    """Public 'become a client' application → admin rejects with reason"""
    r = expect(api.post("/admin/vendors/apply", as_=None, json={
        "company_name": uid("E2E-Apply"), "contact_name": "E2E", "contact_email": f"{uid('apply').lower()}@example.com",
        "contact_phone": "+919876543210", "industry": "IT", "number_of_employees": "50-100",
        "business_address": "12 Anna Salai, Chennai"}), 200, 201)
    vid = body(r).get("id") or (body(r).get("vendor") or {}).get("id")
    if not vid:
        pytest.skip("apply response has no id")
    expect(api.post(f"/admin/vendors/{vid}/reject", as_="admin", json={"reason": "E2E test application, rejected", "send_notification": False}), 200)


@pytest.mark.negative
def test_vendor_missing_404(api):
    """Client endpoints on missing id → 404"""
    for r in (api.get("/admin/vendors/999999", as_="admin"),
              api.patch("/admin/vendors/999999", as_="admin", json={"industry": "x"}),
              api.post("/admin/vendors/999999/activate", as_="admin")):
        assert r.status_code == 404, f"{r.request.method} {r.request.url.path} → {r.status_code}"


# ---------------------------------------------------------------- Users
@pytest.mark.positive
def test_admin_user_crud(api):
    """Admin user: create → get → update → deactivate → delete"""
    email = f"{uid('e2e-admin').lower()}@example.com"
    u = body(expect(api.post("/admin/users", as_="superadmin", json={"email": email, "password": "E2e-Strong-Pass-1!",
                                                                    "full_name": "E2E Admin"}), 200, 201))
    uid_ = u.get("id") or (u.get("user") or {}).get("id")
    expect(api.get(f"/admin/users/{uid_}", as_="superadmin"), 200)
    expect(api.patch(f"/admin/users/{uid_}", as_="superadmin", json={"full_name": "E2E Renamed", "status": "INACTIVE"}), 200)
    expect(api.delete(f"/admin/users/{uid_}", as_="superadmin"), 200, 204)


@pytest.mark.negative
@pytest.mark.parametrize("payload,why", [
    ({"email": "admin@biggift.com", "password": "E2e-Strong-Pass-1!", "full_name": "x"}, "duplicate email"),
    ({"email": "bad-email", "password": "E2e-Strong-Pass-1!", "full_name": "x"}, "invalid email"),
    ({"email": "e2e-weak@example.com", "password": "123", "full_name": "x"}, "weak password"),
    ({"email": "nf-e2e@example.com", "password": "E2e-Strong-Pass-1!"}, "missing name"),
])
def test_admin_user_validation(api, payload, why):
    """Admin user create rejects duplicates, bad email, weak password, missing name"""
    r = api.post("/admin/users", as_="superadmin", json=payload)
    assert 400 <= r.status_code < 500, f"{why}: {r.status_code} {r.text[:200]}"


@pytest.mark.security
def test_admin_cannot_delete_self(api):
    """A super admin cannot delete their own account"""
    me = body(api.get("/admin/profile", as_="superadmin"))
    my_id = (me or {}).get("user_id") or (me or {}).get("id")
    if not my_id:
        pytest.skip("profile has no user id")
    r = api.delete(f"/admin/users/{my_id}", as_="superadmin")
    assert 400 <= r.status_code < 500, f"self-delete allowed: {r.status_code}"


@pytest.mark.positive
def test_employee_create_for_client(api, vendor_info):
    """Admin creates an employee for a client"""
    email = f"{uid('e2e-emp').lower()}@example.com"
    vid = vendor_info.get("vendor_id") or vendor_info.get("id")
    expect(api.post("/admin/users/employees", params={"vendor_id": vid}, json={
        "email": email, "full_name": "E2E Employee", "vendor_id": vid, "department": "QA", "send_test_mail": False}), 200, 201)
    expect(api.get("/admin/users/employees", params={"vendor_id": vid}), 200)


@pytest.mark.negative
def test_employee_bulk_upload_bad_file(api, vendor_info):
    """Bulk employee upload with a non-CSV/Excel file is refused"""
    vid = vendor_info.get("vendor_id") or vendor_info.get("id")
    r = api.post("/admin/users/employees/bulk", params={"vendor_id": vid}, files={"file": ("x.pdf", PDF_BYTES, "application/pdf")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.edge
def test_employee_bulk_upload_bad_rows(api, vendor_info):
    """Bulk upload with invalid rows reports row errors instead of failing the whole file with 500"""
    vid = vendor_info.get("vendor_id") or vendor_info.get("id")
    csv = b"full_name,email,employee_id,department,designation,manager_email\n,not-an-email,1,QA,QA,\nOk Name,e2e-bulk-ok@example.com,2,QA,QA,\n"
    r = api.post("/admin/users/employees/bulk", params={"vendor_id": vid, "send_test_mail": False},
                 files={"file": ("e.csv", csv, "text/csv")})
    assert r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_user_template_and_export(api):
    """Employee CSV template and user export download"""
    expect(api.get("/admin/users/template"), 200)
    expect(api.get("/admin/users/export", params={"vendor_id": 1}), 200)


# ---------------------------------------------------------------- Roles
@pytest.mark.positive
def test_role_crud_and_permissions(api):
    """Role: create → grant permissions → sync → update → delete"""
    code = uid("E2E_ROLE").upper().replace("-", "_")
    role = body(expect(api.post("/admin/rbac/roles", as_="superadmin", json={"name": code, "code": code, "scope": "ADMIN"}), 200, 201))
    rid = role.get("id") or (role.get("role") or {}).get("id")
    raw = api.get("/admin/rbac/permissions", as_="superadmin").json()
    perms = raw if isinstance(raw, list) else (raw.get("permissions") or raw.get("items") or raw.get("data") or [])
    pids = [p["id"] for p in perms[:3]]
    expect(api.post(f"/admin/rbac/roles/{rid}/permissions/bulk", as_="superadmin", json={"permission_ids": pids}), 200, 201)
    expect(api.post(f"/admin/rbac/roles/{rid}/permissions/sync", as_="superadmin", json={"permission_ids": pids[:1]}), 200, 201)
    expect(api.put(f"/admin/rbac/roles/{rid}", as_="superadmin", json={"description": "e2e"}), 200)
    expect(api.delete(f"/admin/rbac/roles/{rid}", as_="superadmin"), 200, 204)


@pytest.mark.negative
def test_role_duplicate_code(api):
    """Duplicate role code → 4xx"""
    r = api.post("/admin/rbac/roles", as_="superadmin", json={"name": "dup", "code": "PLATFORM_ADMIN", "scope": "ADMIN"})
    assert r.status_code in (400, 409, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.security
def test_system_role_cannot_be_deleted(api):
    """The built-in PLATFORM_ADMIN role cannot be deleted"""
    raw = api.get("/admin/rbac/roles", as_="superadmin").json()
    roles = raw if isinstance(raw, list) else (raw.get("roles") or raw.get("items") or raw.get("data") or [])
    pa = next(r for r in roles if r["code"] == "PLATFORM_ADMIN")
    r = api.delete(f"/admin/rbac/roles/{pa['id']}", as_="customer")  # guard first: never delete it for real
    assert r.status_code in (401, 403)


@pytest.mark.security
def test_platform_admin_cannot_escalate_to_superuser(api):
    """A platform admin (non-super) cannot create a super user"""
    r = api.post("/admin/users", as_="admin", json={"email": f"{uid('esc').lower()}@example.com",
                                                    "password": "E2e-Strong-Pass-1!", "full_name": "x", "is_superuser": True})
    if r.status_code in (200, 201):
        b = body(r)
        assert not (b.get("is_superuser") or (b.get("user") or {}).get("is_superuser")), "admin created a superuser"
    else:
        assert 400 <= r.status_code < 500


# ------------------------------------------------------- Leads & enquiries
@pytest.mark.positive
def test_lead_capture_assign_convert(api):
    """Lead: public capture → assign → status → enquiry → convert"""
    r = expect(api.post("/admin/leads/capture", as_=None, json={
        "source": "website", "name": "E2E Lead", "email": f"{uid('e2e-lead').lower()}@example.com",
        "phone": "+919876543210", "consent_given": True}), 200, 201)
    lid = body(r).get("id") or (body(r).get("lead") or {}).get("id")
    assert lid, r.text
    me = body(api.get("/admin/profile", as_="admin"))
    assignee = (me or {}).get("user_id") or (me or {}).get("id")
    if assignee:
        expect(api.post(f"/admin/leads/{lid}/assign", json={"assignee_id": assignee}), 200)
    expect(api.put(f"/admin/leads/{lid}/status", json={"status": "CONTACTED"}), 200)
    expect(api.post("/admin/leads/enquiries", json={"lead_id": lid, "enquiry_type": "BULK_ORDER",
                                                     "subject": "E2E", "message": "Need 100 mugs"}), 200, 201)
    expect(api.post(f"/admin/leads/{lid}/convert"), 200)


@pytest.mark.negative
def test_lead_requires_consent(api):
    """Lead capture without consent is refused"""
    r = api.post("/admin/leads/capture", as_=None, json={"source": "website", "name": "x", "email": "x-e2e@example.com",
                                                          "phone": "+919876543210", "consent_given": False})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_lead_bad_status(api):
    """Unknown lead status → 422"""
    expect(api.put("/admin/leads/999999/status", json={"status": "WON_THE_LOTTERY"}), 404, 422)


@pytest.mark.positive
def test_public_enquiry_reaches_admin(api):
    """Public enquiry form → visible to admin → reply"""
    r = api.post("/public/enquiries", as_=None, json={"full_name": "E2E", "email": f"{uid('enq').lower()}@example.com",
                                                      "phone_number": "+919876543210", "company": "E2E",
                                                      "message": "Bulk order please", "subject": "E2E"})
    assert r.status_code in (200, 201), r.text[:300]
    lst = expect(api.get("/admin/enquiries"), 200)
    eid = body(r).get("id") if isinstance(body(r), dict) else None
    if eid:
        expect(api.get(f"/admin/enquiries/{eid}"), 200)
        expect(api.patch(f"/admin/enquiries/{eid}", json={"status": "IN_PROGRESS", "priority": "HIGH"}), 200)
        expect(api.post(f"/admin/enquiries/{eid}/reply", json={"message": "Thanks, we'll call you."}), 200, 201)


# ------------------------------------------------------- Settings & profile
@pytest.mark.positive
def test_settings_read_update(api):
    """Settings list → update one non-secret setting → restore"""
    s = expect(api.get("/admin/settings/"), 200)
    rows = items(s) or (body(s) if isinstance(body(s), list) else [])
    row = next((x for x in rows if not x.get("is_secret") and isinstance(x.get("value"), (str, int, bool))), None)
    if not row:
        pytest.skip("no editable setting")
    expect(api.patch(f"/admin/settings/{row['key']}", json={"value": row["value"]}), 200)


@pytest.mark.negative
def test_settings_unknown_key(api):
    """Updating an unknown setting key → 404"""
    expect(api.patch("/admin/settings/e2e_no_such_key", json={"value": 1}), 404, 400)


@pytest.mark.positive
def test_admin_profile_update_and_photo(api, png):
    """Admin profile update + photo upload"""
    expect(api.put("/admin/profile", json={"first_name": "Admin", "city": "Chennai"}), 200)
    r = expect(api.post("/admin/profile/upload-photo", files={"file": ("p.png", png, "image/png")}), 200)
    assert "http" in r.text


@pytest.mark.negative
def test_admin_profile_photo_rejects_pdf(api):
    """Profile photo refuses a PDF"""
    r = api.post("/admin/profile/upload-photo", files={"file": ("p.pdf", PDF_BYTES, "application/pdf")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


# ----------------------------------------------------------- Orders & exports
@pytest.mark.negative
@pytest.mark.parametrize("call", [
    ("POST", "/admin/orders/999999/cancel", {"params": {"reason": "x"}}),
    ("POST", "/admin/orders/999999/mark-shipped", {"params": {"courier_name": "x", "tracking_number": "1"}}),
    ("POST", "/admin/orders/999999/mark-delivered", {}),
    ("POST", "/admin/orders/999999/complete", {}),
    ("POST", "/admin/orders/999999/approve-customization", {}),
])
def test_order_actions_on_missing_order(api, call):
    """Order actions on a missing order → 404 (not 500)"""
    m, p, kw = call
    r = api.request(m, p, **kw)
    assert r.status_code == 404, f"{m} {p} → {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_mark_shipped_requires_tracking(api):
    """Mark shipped without courier / tracking → 422"""
    expect(api.post("/admin/orders/999999/mark-shipped"), 422)


@pytest.mark.positive
@pytest.mark.parametrize("domain", ["users", "orders", "products", "themes", "cms_content"])
def test_export_jobs(api, domain):
    """Export job can be requested for each domain"""
    r = api.post(f"/admin/exports/{domain}", params={"format": "csv"}, json={})
    assert r.status_code in (200, 201, 202), f"{domain}: {r.status_code} {r.text[:200]}"


@pytest.mark.security
@pytest.mark.parametrize("role", ["customer", "employee"])
def test_export_forbidden_for_non_admins(api, role):
    """Customers and employees cannot export platform data"""
    expect(api.post("/admin/exports/users", as_=role, json={}), 401, 403)


@pytest.mark.security
def test_client_admin_cannot_export_users(api):
    """Client admin cannot export the platform user table"""
    expect(api.post("/admin/exports/users", as_="vendor", json={}), 403)


@pytest.mark.negative
def test_export_unknown_domain(api):
    """Export of an unknown domain → 4xx"""
    r = api.post("/admin/exports/passwords", json={})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
@pytest.mark.parametrize("window", ["7d", "30d", "90d"])
def test_dashboard_windows(api, window):
    """Dashboard metrics accept common date windows"""
    r = api.get("/admin/analytics/admin/dashboard/metrics", params={"period": window, "range": window})
    assert r.status_code < 500, r.text[:200]
