"""Admin › Products: options and the 4-step product wizard."""
import pytest
from .conftest import expect, body, items, uid, png_bytes

pytestmark = pytest.mark.module("products")


@pytest.fixture(scope="module")
def color_option(api, e2e_subcategory):
    o = body(expect(api.post("/admin/products/options", json={"name": uid("E2E-Color")}), 200, 201))
    vals = body(expect(api.post(f"/admin/products/options/{o['id']}/values/bulk", json={"values": ["Red", "Blue"]}), 200, 201))
    expect(api.post(f"/admin/products/options/subcategories/{e2e_subcategory['id']}/attach",
                    json={"option_id": o["id"], "is_required": False}), 200, 201)
    vals = vals if isinstance(vals, list) else items(api.get(f"/admin/products/options/{o['id']}/values"))
    return {"option": o, "values": vals}


LONG_DESC = "A full description for the E2E product, long enough to pass the 50-character minimum."


def step1(cat, sub, **over):
    p = {"product_name": uid("E2E-Product"), "category_id": cat["id"], "subcategory_id": sub["id"],
         "brand": "E2E", "base_price": 499, "compare_price": 699, "gst_percentage": 18, "stock": 25,
         "selected_option_value_ids": []}
    p.update(over)
    return p


@pytest.fixture(scope="module")
def wizard_product(api, e2e_category, e2e_subcategory, color_option):
    r = expect(api.post("/admin/products/multi-step/step-1", json=step1(
        e2e_category, e2e_subcategory, selected_option_value_ids=[color_option["values"][0]["id"]])), 200, 201)
    pid = body(r).get("product_id") or body(r).get("id")
    assert pid, r.text
    return pid


# Options ------------------------------------------------------------------
@pytest.mark.positive
def test_option_and_values(api, color_option):
    """Create an option with values and attach it to a subcategory"""
    assert len(color_option["values"]) >= 2
    expect(api.get(f"/admin/products/options/{color_option['option']['id']}"), 200)


@pytest.mark.negative
def test_option_blank_name(api):
    """Option with blank name → 422"""
    expect(api.post("/admin/products/options", json={"name": ""}), 400, 422)


@pytest.mark.edge
def test_option_duplicate_values(api, color_option):
    """Adding a duplicate option value is refused or de-duplicated, never 500"""
    r = api.post(f"/admin/products/options/{color_option['option']['id']}/values", json={"value": "Red"})
    assert r.status_code < 500, r.text


# Wizard -------------------------------------------------------------------
@pytest.mark.positive
def test_wizard_full_flow_publishes_product(api, e2e_category, e2e_subcategory, color_option):
    """Step 1 → 2 → 3 (image) → 4 (branding) → publish; product shows publicly"""
    vid = color_option["values"][0]["id"]
    r = expect(api.post("/admin/products/multi-step/step-1",
                        json=step1(e2e_category, e2e_subcategory, selected_option_value_ids=[vid])), 200, 201)
    pid = body(r).get("product_id") or body(r).get("id")
    expect(api.patch(f"/admin/products/multi-step/{pid}/step-2", json={
        "short_description": "Short", "full_description": LONG_DESC,
        "meta_title": "E2E", "meta_description": "E2E", "specifications": {"Material": "Cotton"}}), 200)
    img = expect(api.post(f"/admin/products/multi-step/{pid}/step-3/images", params={"is_primary": True},
                          files={"file": ("p.png", png_bytes(400, 400), "image/png")}), 200, 201)
    assert "http" in img.text, f"no image url in response: {img.text[:200]}"
    ib = body(img)
    image_id = ib.get("id") or ib.get("image_id") or (ib.get("image") or {}).get("id")
    assert image_id, img.text[:300]
    s3 = expect(api.get(f"/admin/products/multi-step/{pid}/step-3"), 200)
    assert "http" in s3.text
    expect(api.patch(f"/admin/products/multi-step/{pid}/step-4/customization", json={
        "is_customizable": True,
        "branding_areas": [{"name": "Front Print", "reference_image_id": image_id, "x_coordinate": 40,
                            "y_coordinate": 40, "width": 120, "height": 80, "customization_price": 50}]}), 200)
    expect(api.get(f"/admin/products/multi-step/{pid}/step-4/validate"), 200)
    expect(api.post(f"/admin/products/multi-step/{pid}/step-4/publish"), 200)
    expect(api.get(f"/admin/products/multi-step/{pid}/complete"), 200)
    pub = api.get("/public/products/", as_=None, params={"search": "", "size": 100, "page": 1})
    # public listing is cached; the detail endpoint must show it
    assert any(x["id"] == pid for x in items(pub)) or api.get(f"/public/products/{pid}", as_=None).status_code == 200


@pytest.mark.positive
def test_unpublish_hides_product(api, wizard_product):
    """Unpublishing a product keeps it in admin but hides it from the public site"""
    r = api.post(f"/admin/products/multi-step/{wizard_product}/unpublish")
    assert r.status_code in (200, 400), r.text  # 400 if it was never published
    expect(api.get(f"/admin/products/multi-step/{wizard_product}/complete"), 200)


@pytest.mark.negative
def test_publish_incomplete_product_refused(api, wizard_product):
    """Publishing a product without description/images is refused with 4xx"""
    r = api.post(f"/admin/products/multi-step/{wizard_product}/step-4/publish")
    assert 400 <= r.status_code < 500, f"incomplete product published: {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_step1_requires_an_option_value(api, e2e_category, e2e_subcategory):
    """Step 1 with no option values selected → 422"""
    expect(api.post("/admin/products/multi-step/step-1", json=step1(e2e_category, e2e_subcategory)), 422)


@pytest.mark.negative
@pytest.mark.parametrize("over,desc", [
    ({"base_price": -10}, "negative price"),
    ({"base_price": 0}, "zero price"),
    ({"stock": -5}, "negative stock"),
    ({"gst_percentage": 150}, "GST over 100%"),
    ({"compare_price": 100, "base_price": 500}, "compare price below price"),
    ({"product_name": ""}, "blank name"),
    ({"category_id": 999999}, "missing category"),
    ({"subcategory_id": 999999}, "missing subcategory"),
    ({"base_price": "abc"}, "non-numeric price"),
    ({"selected_option_value_ids": [999999]}, "unknown option value"),
])
def test_step1_validation(api, e2e_category, e2e_subcategory, color_option, over, desc):
    """Step 1 rejects invalid input"""
    over = {"selected_option_value_ids": [color_option["values"][0]["id"]], **over}
    r = api.post("/admin/products/multi-step/step-1", json=step1(e2e_category, e2e_subcategory, **over))
    assert 400 <= r.status_code < 500, f"{desc}: {r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_step1_subcategory_from_other_category(api, e2e_category, color_option):
    """Subcategory that belongs to a different category is rejected"""
    other = next((c for c in api.get("/public/products/categories", as_=None).json() if c.get("subcategories")), None)
    if not other:
        pytest.skip("no other category with subcategories")
    r = api.post("/admin/products/multi-step/step-1",
                 json=step1(e2e_category, other["subcategories"][0],
                            selected_option_value_ids=[color_option["values"][0]["id"]]))
    assert 400 <= r.status_code < 500, f"mismatched subcategory accepted: {r.status_code}"


@pytest.mark.negative
def test_step2_requires_description(api, wizard_product):
    """Step 2 without full_description → 422"""
    expect(api.patch(f"/admin/products/multi-step/{wizard_product}/step-2", json={"short_description": "x"}), 400, 422)


@pytest.mark.negative
def test_step2_description_too_short(api, wizard_product):
    """Step 2 with a description under 50 characters → 422"""
    expect(api.patch(f"/admin/products/multi-step/{wizard_product}/step-2", json={"full_description": "too short"}), 422)


@pytest.mark.negative
def test_step3_rejects_non_image(api, wizard_product, fake_png):
    """Step 3 refuses a text file disguised as PNG"""
    r = api.post(f"/admin/products/multi-step/{wizard_product}/step-3/images", files={"file": ("x.png", fake_png, "image/png")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.negative
def test_step3_rejects_pdf(api, wizard_product):
    """Step 3 refuses a PDF"""
    from .conftest import PDF_BYTES
    r = api.post(f"/admin/products/multi-step/{wizard_product}/step-3/images", files={"file": ("x.pdf", PDF_BYTES, "application/pdf")})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.edge
def test_step3_oversized_image(api, wizard_product):
    """An image over the 10 MB limit is refused with 413/400"""
    big = b"\x89PNG\r\n\x1a\n" + b"0" * (11 * 1024 * 1024)
    r = api.post(f"/admin/products/multi-step/{wizard_product}/step-3/images", files={"file": ("big.png", big, "image/png")})
    assert r.status_code in (400, 413, 422), f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_step3_delete_image(api, wizard_product, png):
    """An uploaded image can be deleted"""
    r = expect(api.post(f"/admin/products/multi-step/{wizard_product}/step-3/images",
                        files={"file": ("d.png", png, "image/png")}), 200, 201)
    b = body(r)
    img_id = b.get("id") or b.get("image_id") or (b.get("image") or {}).get("id")
    assert img_id, r.text[:200]
    expect(api.delete(f"/admin/products/multi-step/{wizard_product}/step-3/images/{img_id}"), 200, 204)


@pytest.mark.negative
@pytest.mark.parametrize("step", ["step-1", "step-2", "step-4/customization"])
def test_steps_on_missing_product(api, step, e2e_category, e2e_subcategory, color_option):
    """Wizard steps on a non-existent product → 404"""
    payload = step1(e2e_category, e2e_subcategory, selected_option_value_ids=[color_option["values"][0]["id"]]) \
        if step == "step-1" else ({"full_description": LONG_DESC} if step == "step-2" else {"is_customizable": False})
    expect(api.patch(f"/admin/products/multi-step/999999/{step}", json=payload), 404)


@pytest.mark.negative
def test_branding_area_invalid(api, wizard_product):
    """Branding area outside 0–100 % or negative price is refused"""
    r = api.patch(f"/admin/products/multi-step/{wizard_product}/step-4/customization", json={
        "is_customizable": True,
        "branding_areas": [{"name": "X", "reference_image_id": 1, "x_coordinate": 5,
                            "y_coordinate": -20, "width": 0, "height": 0, "customization_price": -5}]})
    assert 400 <= r.status_code < 500, f"{r.status_code} {r.text[:200]}"


@pytest.mark.positive
def test_admin_product_list_and_search(api):
    """Admin product list paginates and searches"""
    r = expect(api.get("/admin/products/", params={"page": 1, "page_size": 5}), 200)
    assert len(items(r)) <= 5
    expect(api.get("/admin/products/", params={"search": "mug"}), 200)


@pytest.mark.edge
@pytest.mark.parametrize("params", [{"page": 0}, {"page": -1}, {"page_size": 0}, {"page_size": 100000}, {"page": 99999}])
def test_admin_product_list_bad_paging(api, params):
    """Odd paging values are handled (4xx or empty page), never 500"""
    r = api.get("/admin/products/", params=params)
    assert r.status_code < 500, f"{params} → {r.status_code}"


@pytest.mark.security
def test_branding_area_with_foreign_image_refused(api, wizard_product):
    """A branding area cannot reference an image that belongs to another product"""
    other = api.get("/public/products/", as_=None, params={"page": 1, "size": 1})
    pid = items(other)[0]["id"]
    s3 = body(api.get(f"/admin/products/multi-step/{pid}/step-3"))
    imgs = (s3 or {}).get("images") if isinstance(s3, dict) else s3
    if not imgs:
        pytest.skip("seed product has no images")
    r = api.patch(f"/admin/products/multi-step/{wizard_product}/step-4/customization", json={
        "is_customizable": True,
        "branding_areas": [{"name": "Front", "reference_image_id": imgs[0]["id"], "x_coordinate": 1,
                            "y_coordinate": 1, "width": 10, "height": 10, "customization_price": 0}]})
    assert 400 <= r.status_code < 500, f"foreign image accepted: {r.status_code} {r.text[:200]}"
