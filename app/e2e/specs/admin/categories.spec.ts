import { test, expect, signedInAs, uniqueName } from "../../fixtures";
import { deleteIfExists } from "../../data";

test.use(signedInAs("admin"));

test.describe("categories (admin)", () => {
  test("create → read → update → subcategory → delete round-trip persists and soft-deletes", async ({ api, cleanup }) => {
    const name = uniqueName("Category");
    const created = await api.post("/api/v1/admin/categories", {
      data: { name, description: "round-trip", display_order: 1 },
    });
    expect(created.ok(), `create category: HTTP ${created.status()}`).toBeTruthy();
    const cat = await created.json();
    const id = cat.id;
    cleanup("delete category", () => deleteIfExists(api, `/api/v1/admin/categories/${id}`));

    // read back the saved value
    const got = await api.get(`/api/v1/admin/categories/${id}`);
    expect(got.ok(), `get category: HTTP ${got.status()}`).toBeTruthy();
    expect((await got.json()).name).toBe(name);

    // update and read the new value
    const updated = await api.patch(`/api/v1/admin/categories/${id}`, { data: { name: `${name} renamed` } });
    expect(updated.ok(), `update category: HTTP ${updated.status()}`).toBeTruthy();
    expect((await updated.json()).name).toBe(`${name} renamed`);

    // subcategory under it
    const sub = await api.post("/api/v1/admin/categories/sub", {
      data: { category_id: id, name: `${name} Sub` },
    });
    expect(sub.ok(), `create subcategory: HTTP ${sub.status()}`).toBeTruthy();
    const subId = (await sub.json()).id;
    cleanup("delete subcategory", () => deleteIfExists(api, `/api/v1/admin/categories/sub/${subId}`));

    // soft-delete subcategory, then category; both stay as inactive rows
    expect((await api.delete(`/api/v1/admin/categories/sub/${subId}`)).ok()).toBeTruthy();
    expect((await api.delete(`/api/v1/admin/categories/${id}`)).ok()).toBeTruthy();
    expect((await (await api.get(`/api/v1/admin/categories/${id}`)).json()).is_active).toBe(false);
  });

  test("rejects invalid category input and missing records", async ({ api }) => {
    const blank = await api.post("/api/v1/admin/categories", { data: { name: "   " } });
    expect(blank.status()).toBe(422);

    const missing = await api.get("/api/v1/admin/categories/999999999");
    expect(missing.status()).toBe(404);
  });

  test("the add-product category dropdown lists categories", async ({ page, api }) => {
    const list = await (await api.get("/api/v1/admin/categories")).json();
    const first = (Array.isArray(list) ? list : []).find((c) => c.is_active !== false && c.name && c.name.trim().length > 0);
    expect(first).toBeTruthy();

    await page.goto("/admin/product-management");
    await page.getByRole("button", { name: /Add New Product/ }).click();
    await page.locator('button[role="combobox"]').filter({ hasText: "Select add product" }).first().click();
    await page.getByRole("option", { name: "Add Product for Normal User" }).click();
    await page.locator('button[role="combobox"]').filter({ hasText: "Select Category" }).first().click();

    await expect(page.getByRole("option", { name: first.name })).toBeVisible();
  });
});
