import { test, expect, signedInAs } from "../../fixtures";

test.use(signedInAs("admin"));

test.describe("admin API — orders & enquiries (read-only + failures)", () => {
  test("orders list is paginated and accepts a status filter", async ({ api }) => {
    const res = await api.get("/api/v1/admin/orders", { params: { limit: 20 } });
    expect(res.ok(), `list orders: HTTP ${res.status()}`).toBeTruthy();
    const body = await res.json();
    expect(body).toHaveProperty("data");
    expect(body).toHaveProperty("meta");

    const filtered = await api.get("/api/v1/admin/orders", { params: { status_filter: "PROCESSING" } });
    expect(filtered.ok(), `filter orders: HTTP ${filtered.status()}`).toBeTruthy();
  });

  test("order transitions on a missing order return 404", async ({ api }) => {
    const res = await api.post("/api/v1/admin/orders/999999/complete");
    expect(res.status()).toBe(404);
  });

  test("a customer cannot list all orders", async ({ customerApi }) => {
    const res = await customerApi.get("/api/v1/admin/orders");
    expect(res.status()).toBe(403);
  });

  test("enquiries list works and a missing enquiry returns 404", async ({ api }) => {
    expect((await api.get("/api/v1/admin/enquiries")).ok()).toBeTruthy();
    expect((await api.get("/api/v1/admin/enquiries/999999")).status()).toBe(404);
  });

  test("public enquiry submission is validated (empty body rejected)", async ({ api }) => {
    const res = await api.post("/api/v1/public/enquiries", { data: {} });
    expect(res.status()).toBe(422);
  });
});

test.describe("admin API — module list endpoints", () => {
  test("dashboard, users, vendors, rbac and themes lists are reachable", async ({ api }) => {
    const endpoints = [
      "/api/v1/dashboard",
      "/api/v1/admin/users",
      "/api/v1/admin/vendors/",
      "/api/v1/admin/rbac/roles",
      "/api/v1/admin/rbac/permissions",
      "/api/v1/admin/themes/multi-step/",
    ];
    for (const path of endpoints) {
      const res = await api.get(path);
      expect(res.ok(), `${path}: HTTP ${res.status()}`).toBeTruthy();
    }
  });
});
