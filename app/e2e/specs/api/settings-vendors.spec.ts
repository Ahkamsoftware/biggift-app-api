import { test, expect, signedInAs } from "../../fixtures";

test.use(signedInAs("admin"));

test.describe("admin settings & vendors", () => {
  test("settings list is reachable", async ({ api }) => {
    const res = await api.get("/api/v1/admin/settings/");
    expect(res.ok(), `settings list: HTTP ${res.status()}`).toBeTruthy();
    expect(Array.isArray(await res.json())).toBeTruthy();
  });

  test("vendors list is reachable and filterable", async ({ api }) => {
    const res = await api.get("/api/v1/admin/vendors/", { params: { status: ["ACTIVE"] } });
    expect(res.ok(), `vendors list: HTTP ${res.status()}`).toBeTruthy();
  });

  test("a missing vendor returns 404", async ({ api }) => {
    expect((await api.get("/api/v1/admin/vendors/999999")).status()).toBe(404);
  });

  test("vendor cannot access admin settings", async ({ vendorApi }) => {
    expect((await vendorApi.get("/api/v1/admin/settings/")).status()).toBe(403);
  });
});
