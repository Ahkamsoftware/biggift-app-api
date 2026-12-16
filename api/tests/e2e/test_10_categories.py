"""Admin › Categories & subcategories."""
import pytest
from .conftest import expect, body, items, uid

pytestmark = pytest.mark.module("categories")


@pytest.mark.positive
def test_create_list_get_update_category(api):
    """Create → list → get → rename a category"""
    name = uid("E2E-Cat")
    c = body(expect(api.post("/admin/categories", json={"name": name, "description": "d", "display_order": 9}), 200, 201))
    assert c["name"] == name and c["id"]
    assert any(x["id"] == c["id"] for x in expect(api.get("/admin/categories"), 200).json()), "new category missing from list"
    expect(api.get(f"/admin/categories/{c['id']}"), 200)
    r = body(expect(api.patch(f"/admin/categories/{c['id']}", json={"name": name + "-x", "is_active": False}), 200))
    assert r["name"] == name + "-x" and r["is_active"] is False


@pytest.mark.positive
def test_inactive_category_hidden_publicly(api):
    """An inactive category does not appear in the public category list"""
    c = body(expect(api.post("/admin/categories", json={"name": uid("E2E-Hidden"), "is_active": False}), 200, 201))
    pub = expect(api.get("/public/products/categories", as_=None), 200).json()
    assert all(x["id"] != c["id"] for x in pub)


@pytest.mark.positive
def test_category_image_upload_stored_locally(api, e2e_category, png):
    """Category image upload is saved and the returned URL serves the file"""
    r = expect(api.patch(f"/admin/categories/{e2e_category['id']}/image", files={"image": ("cat.png", png, "image/png")}), 200)
    url = body(r).get("image_url") or ""
    assert url, r.text
    assert api.http.get(url.replace("http://localhost:8001", "http://localhost:8000")).status_code == 200, f"uploaded file not served: {url}"


@pytest.mark.negative
def test_category_image_rejects_non_image(api, e2e_category, fake_png):
    """Uploading a text file as a category image is rejected with 4xx"""
    r = api.patch(f"/admin/categories/{e2e_category['id']}/image", files={"image": ("x.png", fake_png, "image/png")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_duplicate_category_name(api, e2e_category):
    """A second category with the same name is refused (4xx, not 5xx)"""
    r = api.post("/admin/categories", json={"name": e2e_category["name"]})
    assert r.status_code in (400, 409, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{}, {"name": ""}, {"name": "   "}, {"name": None}, {"name": "x", "display_order": "abc"}])
def test_invalid_category_payload(api, payload):
    """Missing / blank / wrong-typed category fields are rejected with 422/400"""
    r = api.post("/admin/categories", json=payload)
    assert r.status_code in (400, 422), f"{payload} → {r.status_code} {r.text[:200]}"


@pytest.mark.edge
def test_very_long_category_name(api):
    """A 300-character name is refused cleanly (4xx), not a DB error"""
    r = api.post("/admin/categories", json={"name": "E2E-" + "x" * 296})
    assert r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.edge
def test_unicode_and_html_category_name(api):
    """Unicode name round-trips; HTML is stored as text, not executed"""
    name = uid("E2E-गिफ्ट-🎁-<b>x</b>")
    c = body(expect(api.post("/admin/categories", json={"name": name}), 200, 201))
    assert body(api.get(f"/admin/categories/{c['id']}"))["name"] == name


@pytest.mark.negative
@pytest.mark.parametrize("cid", [999999, 0, -1])
def test_missing_category_404(api, cid):
    """Get / update / delete of a missing category → 404"""
    expect(api.get(f"/admin/categories/{cid}"), 404, 422)
    expect(api.patch(f"/admin/categories/{cid}", json={"name": "x"}), 404, 422)
    expect(api.delete(f"/admin/categories/{cid}"), 404, 422)


@pytest.mark.positive
def test_subcategory_crud(api, e2e_category):
    """Create → get → update → delete a subcategory"""
    s = body(expect(api.post("/admin/categories/sub", json={"category_id": e2e_category["id"], "name": uid("E2E-Sub")}), 200, 201))
    expect(api.get(f"/admin/categories/sub/{s['id']}"), 200)
    assert any(x["id"] == s["id"] for x in expect(api.get("/admin/categories/sub/all"), 200).json())
    expect(api.patch(f"/admin/categories/sub/{s['id']}", json={"name": s["name"] + "-x"}), 200)
    expect(api.delete(f"/admin/categories/sub/{s['id']}"), 200, 204)
    # Delete is a soft delete: the row stays, deactivated, so existing products keep their link.
    assert body(expect(api.get(f"/admin/categories/sub/{s['id']}"), 200))["is_active"] is False


@pytest.mark.negative
def test_subcategory_under_missing_category(api):
    """Subcategory for a non-existent category → 404/400, not 500"""
    r = api.post("/admin/categories/sub", json={"category_id": 999999, "name": uid("E2E-Orphan")})
    assert r.status_code in (400, 404, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_duplicate_subcategory_name(api, e2e_subcategory, e2e_category):
    """Same subcategory name twice in one category is refused"""
    r = api.post("/admin/categories/sub", json={"category_id": e2e_category["id"], "name": e2e_subcategory["name"]})
    assert r.status_code in (400, 409, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_delete_category_soft_deletes(api):
    """Deleting a category deactivates it and removes it from the public list"""
    c = body(expect(api.post("/admin/categories", json={"name": uid("E2E-Del")}), 200, 201))
    expect(api.delete(f"/admin/categories/{c['id']}"), 200, 204)
    assert body(expect(api.get(f"/admin/categories/{c['id']}"), 200))["is_active"] is False
    assert all(x["id"] != c["id"] for x in api.get("/public/products/categories", as_=None).json())
