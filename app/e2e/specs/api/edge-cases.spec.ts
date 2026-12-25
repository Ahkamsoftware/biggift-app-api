import { test, expect, signedInAs } from "../../fixtures";

test.use(signedInAs("admin"));

test.describe("API edge cases", () => {
  test("missing resources return 404", async ({ api }) => {
    for (const path of [
      "/api/v1/admin/categories/999999",
      "/api/v1/admin/users/999999",
      "/api/v1/admin/orders/999999",
      "/api/v1/admin/rbac/roles/999999",
    ]) {
      expect((await api.get(path)).status(), `${path}`).toBe(404);
    }
  });

  test("invalid payloads return 422", async ({ api }) => {
    // missing required name
    expect((await api.post("/api/v1/admin/categories", { data: { display_order: 1 } })).status()).toBe(422);
    // wrong type for an integer field
    expect((await api.post("/api/v1/admin/categories", { data: { name: "Edge Case", display_order: "not-a-number" } })).status()).toBe(422);
  });

  test("pagination rejects invalid bounds", async ({ api }) => {
    const pageZero = await api.get("/api/v1/admin/orders", { params: { page: 0 } });
    const sizeZero = await api.get("/api/v1/admin/orders", { params: { page_size: 0 } });
    expect([422, 400], `page=0 → ${pageZero.status()}`).toContain(pageZero.status());
    expect([422, 400], `page_size=0 → ${sizeZero.status()}`).toContain(sizeZero.status());
  });
});
