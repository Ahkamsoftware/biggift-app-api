import type { Page } from "@playwright/test";
import { test, expect } from "../../fixtures";

/** Click a top-level navigation item; on phones it lives in the menu drawer. */
async function openNavItem(page: Page, name: string) {
  const menu = page.getByRole("button", { name: "Open menu" });
  if (await menu.isVisible()) await menu.click();
  await page
    .getByRole("button", { name, exact: true })
    .or(page.getByRole("link", { name, exact: true }))
    .filter({ visible: true })
    .first()
    .click();
}

test.describe("public site", () => {
  test("home page loads with the navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/BIGGIFT|BigGift/i);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  });

  test("navigation reaches About Us and Our Story", async ({ page }) => {
    await page.goto("/");
    await openNavItem(page, "About Us");
    await expect(page).toHaveURL(/\/about-us$/);

    await openNavItem(page, "Our Story");
    await expect(page).toHaveURL(/\/our-journey$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("Our Story shows the sister brands with their logos", async ({ page }) => {
    await page.goto("/our-journey");
    for (const brand of ["Soulgreenie", "Little Big"]) {
      // the <img> logos in the sister-brands section (the animation's SVG also names them)
      const logo = page.locator(`img[alt^="${brand}"]`).filter({ visible: true }).first();
      await logo.scrollIntoViewIfNeeded();
      await expect(logo).toBeVisible();
      // the image file actually loaded
      expect(await logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
  });

  test("the old /about address redirects to /about-us", async ({ page }) => {
    await page.goto("/about");
    await expect(page).toHaveURL(/\/about-us$/);
  });

  test("an unknown address shows the 404 page", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});
