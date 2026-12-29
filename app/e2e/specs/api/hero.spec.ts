/** Hero section endpoints: who may call them, and what the public one reveals. */
import { test, expect } from "../../fixtures";
import { E2E } from "../../env";

test("the public hero needs no sign-in and carries no draft", async ({ request }) => {
  const res = await request.get(`${E2E.apiURL}/api/v1/public/hero`);
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(["single", "rotate", "seasonal"]).toContain(body.mode);
  expect(Object.keys(body)).not.toContain("draft");
});

test("customers, vendors and visitors cannot change the hero", async ({ request, customerApi, vendorApi }) => {
  const calls = ["/api/v1/admin/hero", "/api/v1/admin/hero/access", "/api/v1/admin/hero/revisions"];
  for (const path of calls) {
    expect((await request.get(E2E.apiURL + path)).status()).toBeGreaterThanOrEqual(401);
    for (const api of [customerApi, vendorApi]) expect((await api.get(path)).status()).toBe(403);
  }
  for (const api of [customerApi, vendorApi]) {
    expect((await api.post("/api/v1/admin/hero/publish", { data: { revision: 1 } })).status()).toBe(403);
  }
});
