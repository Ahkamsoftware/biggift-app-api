"""Admin › Content: blogs, banners, case studies, catalogues (3-step wizards + bulk actions)."""
from datetime import datetime, timedelta, timezone
import pytest
from .conftest import expect, body, items, uid, png_bytes, PDF_BYTES

pytestmark = pytest.mark.module("content")
NOW = datetime.now(timezone.utc)
ISO = lambda d: d.isoformat()


def served(api, url):
    """The uploaded file URL actually serves bytes (local /media or S3)."""
    url = (url or "").replace("http://localhost:8001", "http://localhost:8000")
    return url.startswith("http") and api.http.get(url).status_code == 200


def first_url(r):
    import re
    m = re.findall(r'https?://[^"\s]+\.(?:webp|png|jpe?g|pdf)', r.text)
    return m[0] if m else None


# ------------------------------------------------------------------ Blogs
@pytest.fixture(scope="module")
def blog(api):
    r = expect(api.post("/admin/blogs/step-1", json={"title": uid("E2E-Blog"), "target_page": "home",
               "description": "E2E blog body", "content_blocks": [{"type": "paragraph", "text": "hello", "order": 1}]}), 200, 201)
    return body(r)


@pytest.mark.positive
def test_blog_three_steps_and_publish(api, blog):
    """Blog: step 1 → step 2 images (saved locally) → step 3 schedule → visible in list"""
    bid = blog["id"]
    r = expect(api.put(f"/admin/blogs/{bid}/step-2", files={
        "desktop_image": ("d.png", png_bytes(1200, 400), "image/png"),
        "mobile_image": ("m.png", png_bytes(600, 400), "image/png"),
        "thumbnail_image": ("t.png", png_bytes(300, 300), "image/png")}), 200)
    assert served(api, first_url(r)), f"blog image not stored/served: {r.text[:300]}"
    expect(api.put(f"/admin/blogs/{bid}/step-3", json={"is_active": True, "always_active": True}), 200)
    got = body(expect(api.get(f"/admin/blogs/{bid}"), 200))
    assert got["schedule"]["is_active"] is True
    assert any(x["id"] == bid for x in items(expect(api.get("/admin/blogs/", params={"page_size": 100}), 200)))


@pytest.mark.positive
def test_blog_edit_step1(api, blog):
    """Blog step 1 can be edited"""
    r = body(expect(api.put(f"/admin/blogs/{blog['id']}/step-1", json={"title": blog["title"] + " edited"}), 200))
    assert r["title"].endswith("edited")


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{}, {"title": "x"}, {"title": "", "target_page": "home"}, {"title": "   ", "target_page": "home"},
                                     {"title": "x", "target_page": "nowhere"}])
def test_blog_step1_validation(api, payload):
    """Blog step 1 rejects missing title / invalid target page"""
    expect(api.post("/admin/blogs/step-1", json=payload), 400, 422)


@pytest.mark.security
@pytest.mark.parametrize("link", ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html,<script>x</script>", "//evil.example"])
def test_blog_rejects_unsafe_redirect(api, link):
    """Blog CTA link refuses javascript:, data: and protocol-relative URLs"""
    r = api.post("/admin/blogs/step-1", json={"title": uid("E2E"), "target_page": "home", "redirect_url": link})
    assert r.status_code == 422, f"{link} → {r.status_code}"


@pytest.mark.positive
@pytest.mark.parametrize("link", ["/products?category=Apparel", "https://biggift.example/sale", "#faq"])
def test_blog_accepts_safe_redirect(api, link):
    """Blog CTA link accepts site paths and https URLs"""
    expect(api.post("/admin/blogs/step-1", json={"title": uid("E2E"), "target_page": "home", "redirect_url": link}), 200, 201)


@pytest.mark.negative
def test_blog_schedule_end_before_start(api, blog):
    """Blog schedule with end date before start date is refused"""
    r = api.put(f"/admin/blogs/{blog['id']}/step-3", json={"is_active": True, "always_active": False,
                "start_date": ISO(NOW + timedelta(days=5)), "end_date": ISO(NOW + timedelta(days=1))})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_blog_image_rejects_non_image(api, blog, fake_png):
    """Blog step 2 refuses a non-image file"""
    r = api.put(f"/admin/blogs/{blog['id']}/step-2", files={"desktop_image": ("x.png", fake_png, "image/png")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_blog_missing_404(api):
    """Blog endpoints on a missing id → 404"""
    expect(api.get("/admin/blogs/999999"), 404)
    expect(api.put("/admin/blogs/999999/step-1", json={"title": "x"}), 404)
    expect(api.put("/admin/blogs/999999/step-3", json={"is_active": False}), 404)
    expect(api.delete("/admin/blogs/999999"), 404)


@pytest.mark.positive
def test_blog_bulk_status_and_delete(api):
    """Bulk deactivate then bulk delete two blogs"""
    ids = [body(expect(api.post("/admin/blogs/step-1", json={"title": uid("E2E-Bulk"), "target_page": "home"}), 200, 201))["id"]
           for _ in range(2)]
    expect(api.patch("/admin/blogs/bulk-status", json={"ids": ids, "is_active": False}), 200)
    expect(api.request("DELETE", "/admin/blogs/bulk", json={"ids": ids}), 200, 204)
    for i in ids:
        expect(api.get(f"/admin/blogs/{i}"), 404)


@pytest.mark.edge
def test_blog_bulk_with_empty_and_unknown_ids(api):
    """Bulk actions with [] or unknown ids are handled (4xx or no-op), never 500"""
    for r in (api.patch("/admin/blogs/bulk-status", json={"ids": [], "is_active": True}),
              api.request("DELETE", "/admin/blogs/bulk", json={"ids": [999998, 999999]})):
        assert r.status_code < 500, f"{r.request.url.path} → {r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_blog_visible_publicly_when_active(api, blog):
    """An active blog appears on the public blog endpoint"""
    pub = expect(api.get("/public/blogs/", as_=None), 200)
    assert blog["slug"] in pub.text or blog["title"] in pub.text, "active blog missing from public blog list"


# ---------------------------------------------------------------- Banners
@pytest.fixture(scope="module")
def banner(api):
    return body(expect(api.post("/admin/banners/step-1", json={"title": uid("E2E-Banner"), "target_page": "home",
                                                                       "redirect_url": "/products"}), 200, 201))


@pytest.mark.positive
def test_banner_three_steps(api, banner):
    """Banner: step 1 → images → active window → listed"""
    r = expect(api.put(f"/admin/banners/{banner['id']}/step-2", files={
        "desktop_image": ("d.png", png_bytes(1600, 500), "image/png"),
        "mobile_image": ("m.png", png_bytes(800, 600), "image/png")}), 200)
    assert served(api, first_url(r)), f"banner image not stored/served: {r.text[:300]}"
    expect(api.put(f"/admin/banners/{banner['id']}/step-3", json={
        "is_active": True, "always_active": False, "start_date": ISO(NOW - timedelta(days=1)), "end_date": ISO(NOW + timedelta(days=7))}), 200)
    expect(api.get(f"/admin/banners/{banner['id']}"), 200)
    assert any(x["id"] == banner["id"] for x in items(expect(api.get("/admin/banners/", params={"page_size": 100}), 200)))


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{"title": "x", "target_page": "moon"}, {"target_page": "home"},
                                     {"title": "x", "target_page": "home", "redirect_url": "javascript:alert(1)"}])
def test_banner_step1_validation(api, payload):
    """Banner step 1 rejects bad target page, missing title and javascript: URLs"""
    r = api.post("/admin/banners/step-1", json=payload)
    assert 400 <= r.status_code < 500, f"{payload} → {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_banner_end_before_start(api, banner):
    """Banner window with end before start is refused"""
    r = api.put(f"/admin/banners/{banner['id']}/step-3", json={"is_active": True, "always_active": False,
                "start_date": ISO(NOW + timedelta(days=3)), "end_date": ISO(NOW)})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_banner_bulk_and_delete(api):
    """Banner bulk status + delete"""
    b = body(expect(api.post("/admin/banners/step-1", json={"title": uid("E2E-B"), "target_page": "all"}), 200, 201))
    expect(api.patch("/admin/banners/bulk-status", json={"ids": [b["id"]], "is_active": False}), 200)
    expect(api.delete(f"/admin/banners/{b['id']}"), 200, 204)
    expect(api.get(f"/admin/banners/{b['id']}"), 404)


# ----------------------------------------------------------- Case studies
CASE = lambda **o: {"title": uid("E2E-Case"), "client_name": "Acme", "industry": "IT", "challenge": "c",
                    "solution": "s", "result": "r", "status": "draft", **o}


@pytest.mark.positive
def test_case_study_crud_and_media(api):
    """Case study: create → upload banner/thumbnail → publish → list → delete"""
    c = body(expect(api.post("/admin/case-studies/", json=CASE(highlights=["Fast", "Cheap"])), 200, 201))
    r = expect(api.post(f"/admin/case-studies/{c['id']}/upload-media", files={
        "desktop_banner": ("d.png", png_bytes(1200, 400), "image/png"),
        "thumbnail": ("t.png", png_bytes(300, 300), "image/png")}), 200)
    assert served(api, first_url(r)), f"case-study media not stored/served: {r.text[:300]}"
    expect(api.patch(f"/admin/case-studies/{c['id']}", json={"status": "published"}), 200)
    expect(api.get(f"/admin/case-studies/{c['id']}"), 200)
    expect(api.patch("/admin/case-studies/bulk-status", json={"ids": [c["id"]], "status": "archived"}), 200)
    expect(api.delete(f"/admin/case-studies/{c['id']}"), 200, 204)
    expect(api.get(f"/admin/case-studies/{c['id']}"), 404)


@pytest.mark.negative
@pytest.mark.parametrize("drop", ["title", "client_name", "challenge", "solution", "result"])
def test_case_study_required_fields(api, drop):
    """Case study without a required field → 422"""
    p = CASE()
    p.pop(drop)
    expect(api.post("/admin/case-studies/", json=p), 422)


@pytest.mark.negative
def test_case_study_duplicate_slug(api):
    """Two case studies with the same explicit slug → 4xx, not 500"""
    slug = uid("e2e-slug").lower()
    expect(api.post("/admin/case-studies/", json=CASE(slug=slug)), 200, 201)
    r = api.post("/admin/case-studies/", json=CASE(slug=slug))
    assert r.status_code in (400, 409, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.edge
@pytest.mark.parametrize("over", [{"budget": -100}, {"employee_count": -1}])
def test_case_study_negative_numbers(api, over):
    """Negative budget / employee count is refused"""
    r = api.post("/admin/case-studies/", json=CASE(**over))
    assert 400 <= r.status_code < 500, f"{over} → {r.status_code}"


# -------------------------------------------------------------- Catalogue
@pytest.fixture(scope="module")
def cat_category(api):
    r = api.get("/admin/catalogue/categories")
    its = items(r) or (r.json() if isinstance(r.json(), list) else [])
    if its:
        return its[0]
    return body(expect(api.post("/admin/catalogue/categories", json={"name": uid("E2E-CC"), "slug": uid("e2e-cc").lower()}), 200, 201))


@pytest.mark.positive
def test_catalogue_flow_with_pdf(api, cat_category):
    """Catalogue: create → upload PDF + thumbnail (saved locally) → publish → delete"""
    c = body(expect(api.post("/admin/catalogue/", json={"title": uid("E2E-Catalogue"), "slug": uid("e2e-cat").lower(),
                                                          "category_id": cat_category["id"], "status": "DRAFT"}), 200, 201))
    r = expect(api.post(f"/admin/catalogue/{c['id']}/upload-pdf", files={"file": ("c.pdf", PDF_BYTES, "application/pdf")}), 200)
    assert served(api, first_url(r)), f"catalogue PDF not stored/served: {r.text[:300]}"
    expect(api.post(f"/admin/catalogue/{c['id']}/upload-thumbnail", files={"file": ("t.png", png_bytes(), "image/png")}), 200)
    expect(api.patch(f"/admin/catalogue/{c['id']}", json={"status": "PUBLISHED"}), 200)
    expect(api.patch("/admin/catalogue/bulk-status", json={"ids": [c["id"]], "status": "ARCHIVED"}), 200)
    expect(api.delete(f"/admin/catalogue/{c['id']}"), 200, 204)


@pytest.mark.negative
def test_catalogue_pdf_rejects_image(api, cat_category):
    """Catalogue PDF upload refuses a PNG"""
    c = body(expect(api.post("/admin/catalogue/", json={"title": uid("E2E-Cat"), "slug": uid("e2e-c").lower(),
                                                          "category_id": cat_category["id"]}), 200, 201))
    r = api.post(f"/admin/catalogue/{c['id']}/upload-pdf", files={"file": ("x.pdf", png_bytes(), "application/pdf")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_catalogue_missing_category(api):
    """Catalogue with an unknown category → 4xx"""
    r = api.post("/admin/catalogue/", json={"title": uid("E2E"), "slug": uid("e2e").lower(), "category_id": 999999})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_catalogue_duplicate_slug(api, cat_category):
    """Duplicate catalogue slug → 4xx, not 500"""
    slug = uid("e2e-dup").lower()
    expect(api.post("/admin/catalogue/", json={"title": "A", "slug": slug, "category_id": cat_category["id"]}), 200, 201)
    r = api.post("/admin/catalogue/", json={"title": "B", "slug": slug, "category_id": cat_category["id"]})
    assert r.status_code in (400, 409, 422), f"{r.status_code} {r.text[:200]}"
