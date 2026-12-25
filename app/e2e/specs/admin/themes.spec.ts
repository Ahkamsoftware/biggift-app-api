import { test, expect, signedInAs, uniqueName } from "../../fixtures";
import { deleteIfExists } from "../../data";

test.use(signedInAs("admin"));

test.describe("themes (admin)", () => {
  test("create → read → update → delete round-trip", async ({ api, cleanup }) => {
    const name = uniqueName("Theme");
    const created = await api.post("/api/v1/admin/themes/multi-step/step-1", {
      data: { theme_name: name, theme_description: "Round-trip theme for e2e tests.", theme_type: "PLATFORM" },
    });
    expect(created.ok(), `create theme: HTTP ${created.status()}`).toBeTruthy();
    const createdBody = await created.json();
    const id = createdBody.data?.theme_id ?? createdBody.theme_id;
    expect(id).toBeTruthy();
    cleanup("delete theme", () => deleteIfExists(api, `/api/v1/admin/themes/multi-step/${id}`));

    const got = await api.get(`/api/v1/admin/themes/multi-step/${id}`);
    expect(got.ok(), `get theme: HTTP ${got.status()}`).toBeTruthy();
    const gotBody = await got.json();
    expect(gotBody.data?.title ?? gotBody.title).toBe(name);

    const updated = await api.patch(`/api/v1/admin/themes/multi-step/${id}/step-1`, {
      data: { theme_name: `${name} renamed`, theme_description: "Renamed round-trip theme for e2e.", theme_type: "PLATFORM" },
    });
    expect(updated.ok(), `update theme: HTTP ${updated.status()}`).toBeTruthy();

    const del = await api.delete(`/api/v1/admin/themes/multi-step/${id}`);
    expect(del.ok(), `delete theme: HTTP ${del.status()}`).toBeTruthy();
    expect((await api.get(`/api/v1/admin/themes/multi-step/${id}`)).status()).toBe(404);
  });

  test("rejects a theme with an empty name", async ({ api }) => {
    const res = await api.post("/api/v1/admin/themes/multi-step/step-1", {
      data: { theme_name: "   ", theme_description: "x".repeat(20), theme_type: "PLATFORM" },
    });
    expect(res.status()).toBe(422);
  });
});
