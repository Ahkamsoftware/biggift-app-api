import { test, expect } from "../../fixtures";

test.describe("storefront", () => {
  test("products list and product detail render seeded products", async ({ page, api }) => {
    const res = await api.get("/api/v1/public/products/", { params: { size: 100 } });
    expect(res.ok(), `public products: HTTP ${res.status()}`).toBeTruthy();
    const items = ((await res.json()) as { items?: { slug: string }[] }).items ?? [];
    expect(items.length).toBeGreaterThan(0);

    await page.goto("/products");
    await page.waitForResponse((r) => r.url().includes("/api/v1/public/products/") && r.request().method() === "GET");
    await expect(page.getByText("Error Loading Products")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Add to Cart/ }).first()).toBeVisible();

    await page.goto(`/product/${items[0].slug}`);
    await expect(page.getByRole("heading", { name: "Product not found" })).toHaveCount(0);
  });

  test("public content routes render (no 404 page)", async ({ page }) => {
    const routes = ["/blog", "/catalogue", "/themes", "/case-studies", "/brand-store", "/about-us", "/contact", "/our-journey"];
    for (const route of routes) {
      await page.goto(route);
      await expect(page.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
    }
  });
});
