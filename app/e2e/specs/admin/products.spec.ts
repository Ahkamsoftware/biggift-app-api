import type { Page } from "@playwright/test";
import { test, expect, signedInAs, lastToast, apiResponse } from "../../fixtures";
import { ensureFixtureProduct, getProduct, productTaxonomy, FIXTURE_PRODUCT_NAME } from "../../data";

test.use(signedInAs("admin"));

const dialog = (page: Page) => page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: /^Edit / }) });

/** The card of a product in the admin list. */
function productCard(page: Page, name: string) {
  return page
    .locator("div")
    .filter({ hasText: name })
    .filter({ has: page.getByRole("button", { name: "Edit Product" }) })
    .last();
}

test.describe("product management", () => {
  test.describe.configure({ mode: "serial" }); // they share the fixture product

  test.beforeEach(async () => {
    test.setTimeout(180_000);
  });

  test("a live product is locked until it is unpublished, then step 1 saves", async ({ page, api, cleanup }) => {
    const product = await ensureFixtureProduct(api);
    expect(product.status).toBe("PUBLISHED");
    // leave it live again, whatever happens below
    cleanup("republish fixture product", () => ensureFixtureProduct(api));

    await page.goto("/admin/product-management");
    await page.getByPlaceholder(/^Search/).fill(FIXTURE_PRODUCT_NAME);
    const card = productCard(page, FIXTURE_PRODUCT_NAME);
    await card.getByRole("button", { name: "Edit Product" }).click();

    const d = dialog(page);
    await expect(d.getByRole("heading", { name: "Edit Product" })).toBeVisible();
    await expect(d.getByPlaceholder("Enter Product Name")).toHaveValue(FIXTURE_PRODUCT_NAME);
    const productIdField = d.locator("div.space-y-1").filter({ has: page.locator("label", { hasText: "Product ID" }) }).locator("input");
    await expect(productIdField).toHaveValue(`BG-P-${String(product.id).padStart(3, "0")}`);

    // locked while live
    await expect(d.getByText("This product is live.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save & Continue" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Mark As Draft" })).toBeDisabled();

    const unpublished = await apiResponse(page, "POST", new RegExp(`/multi-step/${product.id}/unpublish$`), () =>
      d.getByRole("button", { name: "Unpublish to edit" }).click(),
    );
    expect(unpublished.status, "unpublish").toBeLessThan(300);
    await expect(d.getByText("This product is live.")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Save & Continue" })).toBeEnabled();

    // editing an existing product's step 1 used to fail with a foreign-key error on its variants
    await d.getByPlaceholder("Enter Stock Availability").fill("37");
    const saved = await apiResponse(page, "PATCH", new RegExp(`/multi-step/${product.id}/step-1$`), () =>
      page.getByRole("button", { name: "Save & Continue" }).click(),
    );
    expect(saved.status, `step-1 save: ${JSON.stringify(saved.body)}`).toBe(200);
    await expect(lastToast(page)).toContainText("Basic details saved");

    const after = await getProduct(api, product.id);
    expect(after.status).not.toBe("PUBLISHED");
    expect(after.stock).toBe(37);
    // the variant was kept and updated, not recreated
    expect(after.variants.map((v) => v.id)).toEqual(product.variants.map((v) => v.id));
  });

  test("deleting a product archives it and removes it from the list", async ({ page, api }) => {
    const { categoryId, subcategoryId, optionValueId } = await productTaxonomy(api);
    const name = `E2E Delete ${Date.now().toString(36)}`;

    const created = await api.post("/api/v1/admin/products/multi-step/step-1", {
      data: {
        product_name: name,
        brand: null,
        category_id: categoryId,
        subcategory_id: subcategoryId,
        base_price: 100,
        compare_price: 150,
        gst_percentage: 18,
        stock: 5,
        selected_option_value_ids: [optionValueId],
        product_visibility: "PUBLIC",
        vendor_ids: [],
      },
    });
    expect(created.ok(), `create product: HTTP ${created.status()}`).toBeTruthy();
    const createdBody = await created.json();
    const id = (createdBody as { data?: { id: number } }).data?.id ?? (createdBody as { id: number }).id;

    await page.goto("/admin/product-management");
    await page.getByPlaceholder(/^Search/).fill(name);
    const card = productCard(page, name);
    await card.getByRole("button", { name: "Delete Product" }).click();

    const confirm = page.getByRole("alertdialog");
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(lastToast(page)).toContainText("Product deleted successfully");

    // the archived product no longer shows up in the (still-filtered) list
    await expect(page.getByText("No products found")).toBeVisible();

    // the product is soft-deleted: status is ARCHIVED, not hard-removed
    const after = await getProduct(api, id);
    expect(after.status).toBe("ARCHIVED");
  });
});
