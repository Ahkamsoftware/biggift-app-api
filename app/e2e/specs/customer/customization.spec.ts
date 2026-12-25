import { test, expect, type APIRequestContext } from "../../fixtures";

async function firstProductId(api: APIRequestContext): Promise<number> {
  const res = await api.get("/api/v1/public/products/", { params: { size: 100 } });
  const items = ((await res.json()) as { items?: { id: number }[] }).items ?? [];
  return items[0]?.id;
}

test.describe("customization saved designs", () => {
  test("create → list → delete round-trip", async ({ api, customerApi, cleanup }) => {
    const productId = await firstProductId(api);
    expect(productId).toBeTruthy();

    const created = await customerApi.post("/api/v1/customizations/saved-designs", {
      data: { product_id: productId, zones_data: { front: { text: "E2E" } } },
    });
    expect(created.ok(), `create design: HTTP ${created.status()}`).toBeTruthy();
    const body = await created.json();
    const id = body.data?.id ?? body.id;
    expect(id).toBeTruthy();
    cleanup("delete design", () => customerApi.delete(`/api/v1/customizations/saved-designs/${id}`));

    const list = await customerApi.get("/api/v1/customizations/saved-designs");
    expect(list.ok(), `list designs: HTTP ${list.status()}`).toBeTruthy();
    const designs = (await list.json()) as { id: number }[];
    expect(Array.isArray(designs) && designs.some((d) => d.id === id)).toBeTruthy();

    expect((await customerApi.delete(`/api/v1/customizations/saved-designs/${id}`)).ok()).toBeTruthy();
  });
});
