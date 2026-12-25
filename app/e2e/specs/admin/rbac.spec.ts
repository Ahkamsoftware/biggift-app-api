import { test, expect, signedInAs, uniqueName } from "../../fixtures";
import { deleteIfExists } from "../../data";

test.use(signedInAs("admin"));

test.describe("rbac (admin)", () => {
  test("create → read → update → delete role round-trip", async ({ api, cleanup }) => {
    const stamp = Date.now().toString(36).toUpperCase();
    const name = uniqueName("Role");
    const code = `E2E_ROLE_${stamp}`;
    const created = await api.post("/api/v1/admin/rbac/roles", {
      data: { name, code, scope: "ADMIN", description: "round-trip role" },
    });
    expect(created.ok(), `create role: HTTP ${created.status()}`).toBeTruthy();
    const body = await created.json();
    const id = body.data?.id ?? body.id;
    expect(id).toBeTruthy();
    cleanup("delete role", () => deleteIfExists(api, `/api/v1/admin/rbac/roles/${id}`));

    const got = await api.get(`/api/v1/admin/rbac/roles/${id}`);
    expect(got.ok(), `get role: HTTP ${got.status()}`).toBeTruthy();
    const gotBody = await got.json();
    expect(gotBody.data?.name ?? gotBody.name).toBe(name);

    const updated = await api.put(`/api/v1/admin/rbac/roles/${id}`, { data: { name: `${name} renamed` } });
    expect(updated.ok(), `update role: HTTP ${updated.status()}`).toBeTruthy();

    expect((await api.delete(`/api/v1/admin/rbac/roles/${id}`)).ok()).toBeTruthy();
  });

  test("rejects a role with a missing name", async ({ api }) => {
    const res = await api.post("/api/v1/admin/rbac/roles", { data: { name: "", code: "BAD_CODE", scope: "ADMIN" } });
    expect(res.status()).toBe(422);
  });
});
