import { test, expect, signedInAs } from "../../fixtures";

test.describe("admin dashboard", () => {
  test.use(signedInAs("admin"));
  test("renders", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
  });
});

test.describe("vendor (client-admin) dashboard", () => {
  test.use(signedInAs("vendor"));
  test("renders", async ({ page }) => {
    await page.goto("/client-admin/dashboard");
    await expect(page.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
  });
});

test.describe("customer profile", () => {
  test.use(signedInAs("customer"));
  test("renders", async ({ page }) => {
    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
  });
});

test.describe("employee dashboard", () => {
  test.use(signedInAs("employee"));
  test("renders", async ({ page }) => {
    await page.goto("/client-employee/dashboard");
    await expect(page.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
  });
});
