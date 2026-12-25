import type { Page } from "@playwright/test";
import { test, expect, lastToast } from "../../fixtures";
import { E2E } from "../../env";

const form = (page: Page) => page.locator("form").filter({ has: page.getByRole("button", { name: /Log In/ }) });
const email = (page: Page) => form(page).getByPlaceholder("Enter your email");
const password = (page: Page) => form(page).getByPlaceholder("Enter your password");

test.describe("role logins", () => {
  const roles = [
    { name: "vendor", path: "/login/client-admin", home: /\/client-admin\/dashboard/, endpoint: "/auth/vendor/login" },
    { name: "employee", path: "/login/employee", home: /\/client-employee\/dashboard/, endpoint: "/auth/employee/login" },
    { name: "customer", path: "/login/normal", home: /\/profile/, endpoint: "/auth/login" },
  ] as const;

  for (const role of roles) {
    test(`${role.name} can log in`, async ({ page }) => {
      await page.goto(role.path);
      await email(page).fill(E2E.accounts[role.name].email);
      await password(page).fill(E2E.accounts[role.name].password);
      const [res] = await Promise.all([
        page.waitForResponse((r) => r.url().includes(role.endpoint) && r.request().method() === "POST"),
        page.getByRole("button", { name: /Log In/ }).click(),
      ]);
      expect(res.status(), `${role.name} login response`).toBe(200);
      await expect(page).toHaveURL(role.home);
      expect(await page.evaluate(() => localStorage.getItem("biggift-role"))).toBe(role.name);
    });
  }

  test("a wrong password shows an error and stays on the login page", async ({ page }) => {
    await page.goto("/login/client-admin");
    await email(page).fill("e2e-nobody@example.com");
    await password(page).fill("wrong-password-123");
    await page.getByRole("button", { name: /Log In/ }).click();
    await expect(lastToast(page)).toContainText("Login Failed");
    await expect(page).toHaveURL(/\/login\/client-admin/);
  });
});
