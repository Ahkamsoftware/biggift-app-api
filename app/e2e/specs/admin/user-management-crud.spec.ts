import { test, expect, signedInAs } from "../../fixtures";
import { deleteIfExists } from "../../data";

test.use(signedInAs("admin"));

test.describe("user management (admin)", () => {
  test("create → read → update → delete sub-admin round-trip", async ({ api, cleanup }) => {
    const email = `e2e-admin-${Date.now().toString(36)}@example.com`;
    const created = await api.post("/api/v1/admin/users", {
      data: { email, full_name: "E2E Sub Admin", password: "E2ePass123!", is_superuser: false },
    });
    expect(created.ok(), `create user: HTTP ${created.status()}`).toBeTruthy();
    const body = await created.json();
    const id = body.data?.id ?? body.id;
    expect(id).toBeTruthy();
    cleanup("delete user", () => deleteIfExists(api, `/api/v1/admin/users/${id}`));

    const list = await api.get("/api/v1/admin/users", { params: { search: email } });
    expect(list.ok(), `list users: HTTP ${list.status()}`).toBeTruthy();
    const listBody = await list.json();
    const data = (listBody.data ?? listBody) as { email: string }[];
    expect(Array.isArray(data) && data.some((u) => u.email === email)).toBeTruthy();

    const updated = await api.patch(`/api/v1/admin/users/${id}`, { data: { full_name: "E2E Sub Admin Renamed" } });
    expect(updated.ok(), `update user: HTTP ${updated.status()}`).toBeTruthy();

    expect((await api.delete(`/api/v1/admin/users/${id}`)).ok()).toBeTruthy();
  });

  test("rejects creating a user with an invalid email", async ({ api }) => {
    const res = await api.post("/api/v1/admin/users", { data: { email: "not-an-email", full_name: "Bad" } });
    expect(res.status()).toBe(422);
  });
});
