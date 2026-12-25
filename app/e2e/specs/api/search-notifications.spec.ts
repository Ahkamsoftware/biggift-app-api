import { test, expect, signedInAs } from "../../fixtures";

test.describe("search", () => {
  test.use(signedInAs("admin"));

  test("universal search returns results", async ({ api }) => {
    const res = await api.get("/api/v1/system/search/universal", { params: { q: "apparel" } });
    expect(res.ok(), `search: HTTP ${res.status()}`).toBeTruthy();
    expect((await res.json())).toHaveProperty("results");
  });

  test("universal search requires a query", async ({ api }) => {
    expect((await api.get("/api/v1/system/search/universal")).status()).toBe(422);
  });
});

test.describe("customer notifications", () => {
  test("customer can list notifications", async ({ customerApi }) => {
    expect((await customerApi.get("/api/v1/customer/notifications")).ok()).toBeTruthy();
  });
});
