import { test, expect, signedInAs } from "../../fixtures";

test.use(signedInAs("admin"));

test.describe("admin product requests & content", () => {
  test("product requests list is reachable", async ({ api }) => {
    expect((await api.get("/api/v1/admin/product-requests/")).ok()).toBeTruthy();
  });

  test("content list is reachable", async ({ api }) => {
    expect((await api.get("/api/v1/admin/content/")).ok()).toBeTruthy();
  });

  test("content create requires a title", async ({ api }) => {
    const res = await api.post("/api/v1/admin/content/", { data: { content_type: "STATIC_PAGE", slug: "e2e-test" } });
    expect(res.status()).toBe(422);
  });
});
