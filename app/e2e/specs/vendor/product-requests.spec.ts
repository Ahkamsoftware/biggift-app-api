import { test, expect, uniqueName } from "../../fixtures";

test.describe("vendor product requests & wallet", () => {
  test("create → list → detail round-trip", async ({ vendorApi }) => {
    const name = uniqueName("Request");
    const created = await vendorApi.post("/api/v1/vendor/product-requests/", {
      data: { product_name: name, description: "E2E test product request for automated testing." },
    });
    expect(created.ok(), `create request: HTTP ${created.status()}`).toBeTruthy();
    const body = await created.json();
    const id = body.data?.id ?? body.id;
    expect(id).toBeTruthy();

    const list = await vendorApi.get("/api/v1/vendor/product-requests/");
    expect(list.ok(), `list requests: HTTP ${list.status()}`).toBeTruthy();

    const detail = await vendorApi.get(`/api/v1/vendor/product-requests/${id}`);
    expect(detail.ok(), `get request: HTTP ${detail.status()}`).toBeTruthy();
  });

  test("wallet balance and transactions are reachable", async ({ vendorApi }) => {
    expect((await vendorApi.get("/api/v1/vendor/wallet/vendor/balance")).ok()).toBeTruthy();
    expect((await vendorApi.get("/api/v1/vendor/wallet/transactions")).ok()).toBeTruthy();
  });

  test("rejects a request missing its description", async ({ vendorApi }) => {
    const res = await vendorApi.post("/api/v1/vendor/product-requests/", {
      data: { product_name: "E2E Request Missing Desc" },
    });
    expect(res.status()).toBe(422);
  });
});
