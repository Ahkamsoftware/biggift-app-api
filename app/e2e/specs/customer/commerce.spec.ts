import { test, expect, type APIRequestContext } from "../../fixtures";

async function firstProductId(api: APIRequestContext): Promise<number> {
  const res = await api.get("/api/v1/public/products/", { params: { size: 100 } });
  const items = ((await res.json()) as { items?: { id: number }[] }).items ?? [];
  return items[0]?.id;
}

test.describe("customer commerce", () => {
  test("wishlist add → list → remove round-trip", async ({ api, customerApi }) => {
    const productId = await firstProductId(api);
    expect(productId).toBeTruthy();

    const added = await customerApi.post("/api/v1/customer/wishlist/items", { data: { product_id: productId } });
    expect(added.ok(), `wishlist add: HTTP ${added.status()}`).toBeTruthy();

    const list = await customerApi.get("/api/v1/customer/wishlist/");
    const body = await list.json();
    const items = (body.data?.items ?? body.items ?? []) as { product_id: number; id: number }[];
    expect(items.some((i) => i.product_id === productId || i.id === productId)).toBeTruthy();

    expect((await customerApi.delete(`/api/v1/customer/wishlist/products/${productId}`)).ok()).toBeTruthy();

    const after = await customerApi.get("/api/v1/customer/wishlist/");
    const afterBody = await after.json();
    const afterItems = (afterBody.data?.items ?? afterBody.items ?? []) as { product_id: number; id: number }[];
    expect(afterItems.some((i) => i.product_id === productId || i.id === productId)).toBeFalsy();
  });

  test("cart add → update → remove round-trip", async ({ api, customerApi }) => {
    const productId = await firstProductId(api);
    expect(productId).toBeTruthy();

    const added = await customerApi.post("/api/v1/customer/cart/items", {
      data: { product_id: productId, quantity: 1, variant_id: null },
    });
    expect(added.ok(), `cart add: HTTP ${added.status()}`).toBeTruthy();

    const cart = await customerApi.get("/api/v1/customer/cart");
    const cartBody = await cart.json();
    const items = (cartBody.data?.items ?? cartBody.items ?? []) as { id: number; product_id: number }[];
    const item = items.find((i) => i.product_id === productId);
    expect(item).toBeTruthy();

    const updated = await customerApi.patch(`/api/v1/customer/cart/items/${item.id}`, { data: { quantity: 2 } });
    expect(updated.ok(), `cart update: HTTP ${updated.status()}`).toBeTruthy();

    expect((await customerApi.delete(`/api/v1/customer/cart/items/${item.id}`)).ok()).toBeTruthy();
  });
});
