import { test, expect, signedInAs } from "../../fixtures";

test.use(signedInAs("admin"));

test.describe("admin analytics & exports", () => {
  test("analytics endpoints are reachable", async ({ api }) => {
    const endpoints = [
      "/api/v1/admin/analytics/products",
      "/api/v1/admin/analytics/orders",
      "/api/v1/admin/analytics/users",
      "/api/v1/admin/analytics/admin/dashboard/stats",
    ];
    for (const path of endpoints) {
      const res = await api.get(path);
      expect(res.ok(), `${path}: HTTP ${res.status()}`).toBeTruthy();
    }
  });

  test("exports jobs list is reachable", async ({ api }) => {
    expect((await api.get("/api/v1/admin/exports/jobs")).ok()).toBeTruthy();
  });
});
