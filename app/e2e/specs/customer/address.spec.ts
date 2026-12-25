import { test, expect } from "../../fixtures";

test.describe("customer address CRUD", () => {
  test("create → read → update → delete address round-trip", async ({ customerApi, cleanup }) => {
    const created = await customerApi.post("/api/v1/customer/profile/me/addresses", {
      data: {
        label: "Home",
        full_name: "E2E Test",
        phone: "9999999999",
        line1: "123 Test Street",
        line2: null,
        city: "Bangalore",
        state: "Karnataka",
        pincode: "560001",
        country: "India",
        is_default: false,
      },
    });
    expect(created.ok(), `create address: HTTP ${created.status()}`).toBeTruthy();
    const body = await created.json();
    const id = body.data?.id ?? body.id;
    expect(id).toBeTruthy();
    cleanup("delete address", () => customerApi.delete(`/api/v1/customer/profile/me/addresses/${id}`));

    const list = await customerApi.get("/api/v1/customer/profile/me/addresses");
    expect(list.ok(), `list addresses: HTTP ${list.status()}`).toBeTruthy();
    const listBody = await list.json();
    const data = (listBody.data ?? listBody) as { id: number }[];
    expect(Array.isArray(data) && data.some((a) => a.id === id)).toBeTruthy();

    const updated = await customerApi.patch(`/api/v1/customer/profile/me/addresses/${id}`, { data: { city: "Mumbai" } });
    expect(updated.ok(), `update address: HTTP ${updated.status()}`).toBeTruthy();

    expect((await customerApi.delete(`/api/v1/customer/profile/me/addresses/${id}`)).ok()).toBeTruthy();
  });

  test("rejects an address missing a required field", async ({ customerApi }) => {
    const res = await customerApi.post("/api/v1/customer/profile/me/addresses", {
      data: {
        label: "Home",
        phone: "9999999999",
        line1: "123 Test Street",
        city: "Bangalore",
        state: "Karnataka",
        pincode: "560001",
        country: "India",
      },
    });
    expect(res.status()).toBe(422);
  });
});
