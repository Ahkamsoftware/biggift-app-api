import type { Page } from "@playwright/test";
import { test, expect, lastToast } from "../../fixtures";
import { E2E, hasAccount } from "../../env";

// these specs start signed out
test.describe("admin login", () => {
  // scope to the login form: the footer's newsletter box also has an email field
  const form = (page: Page) => page.locator("form").filter({ has: page.getByRole("button", { name: /Log In/ }) });
  const email = (page: Page) => form(page).getByPlaceholder("Enter your email");
  const password = (page: Page) => form(page).getByPlaceholder("Enter your password");

  test.beforeEach(async ({ page }) => {
    await page.goto("/login/admin");
  });

  test("an empty form shows field errors and sends nothing", async ({ page }) => {
    let loginCalls = 0;
    page.on("request", (r) => {
      if (r.url().includes("/auth/admin/login")) loginCalls++;
    });
    await page.getByRole("button", { name: /Log In/ }).click();
    await expect(page.getByText("Email is required")).toBeVisible();
    await expect(page.getByText("Password is required")).toBeVisible();
    expect(loginCalls).toBe(0);
  });

  test("an invalid email format is caught before submitting", async ({ page }) => {
    let loginCalls = 0;
    page.on("request", (r) => {
      if (r.url().includes("/auth/admin/login")) loginCalls++;
    });
    await email(page).fill("not-an-email");
    await password(page).fill("whatever123");
    await page.getByRole("button", { name: /Log In/ }).click();
    // the email field is type="email": the browser itself blocks the submit
    expect(await email(page).evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
    await expect(page).toHaveURL(/\/login\/admin/);
    expect(loginCalls).toBe(0);
  });

  test("wrong credentials show an error and stay on the login page", async ({ page }) => {
    await email(page).fill("e2e-nobody@example.com");
    await password(page).fill("wrong-password-123");
    await page.getByRole("button", { name: /Log In/ }).click();
    await expect(lastToast(page)).toContainText("Login Failed");
    await expect(page).toHaveURL(/\/login\/admin/);
  });

  test("valid credentials open the admin dashboard", async ({ page }) => {
    test.skip(!hasAccount("admin"), "no admin test account configured");
    // the API allows 5 logins a minute per IP; global setup and the test above share it
    test.setTimeout(150_000);
    await email(page).fill(E2E.accounts.admin.email);
    await password(page).fill(E2E.accounts.admin.password);
    const submit = async () => {
      const [res] = await Promise.all([
        page.waitForResponse((r) => r.url().includes("/auth/admin/login") && r.request().method() === "POST"),
        page.getByRole("button", { name: /Log In/ }).click(),
      ]);
      return res;
    };
    let res = await submit();
    if (res.status() === 429) {
      const wait = Math.min(Number(res.headers()["retry-after"] ?? 60), 65);
      await page.waitForTimeout((wait + 1) * 1000);
      res = await submit();
    }
    expect(res.status(), "admin login response").toBe(200);
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    expect(await page.evaluate(() => localStorage.getItem("biggift-role"))).toBe("admin");
  });

  test("an admin page asks a signed-out visitor to log in", async ({ page }) => {
    await page.goto("/admin/product-management");
    await expect(page).toHaveURL(/\/login\/admin/);
  });
});
