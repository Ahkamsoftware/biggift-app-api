/**
 * Shared test fixtures.
 *
 *   import { test, expect } from "../fixtures";
 *   test.use(signedInAs("admin"));
 *
 * - `api`      admin-authenticated API client, for setup and cleanup
 * - `cleanup`  register undo steps; they run after the test even when it fails
 * - every test fails on an uncaught page error or an API 5xx response
 */
import fs from "node:fs";
import path from "node:path";
import { test as base, expect, type APIRequestContext, type Locator, type Page, type Response, type TestInfo } from "@playwright/test";
import { E2E, authFile, hasAccount, type Role } from "./env";

type Fixtures = {
  api: APIRequestContext;
  vendorApi: APIRequestContext;
  customerApi: APIRequestContext;
  employeeApi: APIRequestContext;
  cleanup: (label: string, undo: () => Promise<unknown>) => void;
  /** set false in a spec that expects a server error */
  failOnServerErrors: boolean;
  _guard: void;
};

/** Run the spec file signed in as this role; skipped when the role has no test account. */
export function signedInAs(role: Role) {
  return { _role: role } as const;
}

/** Read the signed-in access token for a role from its saved browser state. */
function readToken(role: Role): string {
  const state = JSON.parse(fs.readFileSync(authFile(role), "utf8"));
  return state.origins[0].localStorage.find((i: { name: string }) => i.name === "biggift-token").value;
}

/** Build an API client authenticated as `role`, skipping when that role has no saved session. */
function roleApi(role: Role) {
  return async ({ playwright }: { playwright: typeof import("playwright-core") }, use: (ctx: APIRequestContext) => Promise<void>, testInfo: TestInfo) => {
    if (!fs.existsSync(authFile(role))) testInfo.skip(true, `no ${role} test account configured`);
    const ctx = await playwright.request.newContext({
      baseURL: E2E.apiURL,
      extraHTTPHeaders: { Authorization: `Bearer ${readToken(role)}` },
    });
    await use(ctx);
    await ctx.dispose();
  };
}

export const test = base.extend<Fixtures & { _role: Role | undefined }>({
  _role: [undefined, { option: true }],
  failOnServerErrors: [true, { option: true }],

  // resolved when the test runs (after global-setup has signed in); a role
  // without a test account skips the spec instead of failing it
  storageState: async ({ storageState, _role }, use, testInfo) => {
    if (!_role) return use(storageState);
    if (!hasAccount(_role) || !fs.existsSync(authFile(_role))) {
      testInfo.skip(true, `no ${_role} test account configured (see e2e/.env.example)`);
    }
    await use(authFile(_role));
  },

  api: roleApi("admin"),
  vendorApi: roleApi("vendor"),
  customerApi: roleApi("customer"),
  employeeApi: roleApi("employee"),

  cleanup: async ({}, use) => {
    const steps: { label: string; undo: () => Promise<unknown> }[] = [];
    await use((label, undo) => steps.push({ label, undo }));
    const failures: string[] = [];
    for (const step of steps.reverse()) {
      try {
        await step.undo();
      } catch (e) {
        failures.push(`${step.label}: ${(e as Error).message}`);
      }
    }
    if (failures.length) console.warn(`[e2e] cleanup problems:\n  ${failures.join("\n  ")}`);
  },

  _guard: [
    async ({ page, failOnServerErrors }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));
      page.on("response", (res: Response) => {
        if (!failOnServerErrors || !res.url().startsWith(E2E.apiURL) || res.status() < 500) return;
        const pathname = new URL(res.url()).pathname;
        if (E2E.ignoreApi5xx.some((re) => re.test(pathname))) return;
        problems.push(`API ${res.status()} ${res.request().method()} ${pathname}`);
      });
      await use();
      expect(problems, "uncaught page errors / API 5xx during the test").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** A name that marks records as test data and doesn't collide between runs. */
export const uniqueName = (label: string) => `E2E ${label} ${Date.now().toString(36)}`;

/** Path of a file in e2e/fixtures. */
export const fixtureFile = (name: string) => path.join(E2E.fixturesDir, name);

/** The newest toast (title + description). */
export const lastToast = (page: Page) => page.locator("li[role=status]").last();

/** The hidden file input of an admin ImageUpload box, found by the box's heading. */
export const imageInput = (scope: Locator, title: string) =>
  scope
    .locator("div.mb-6")
    .filter({ has: scope.page().getByRole("heading", { name: title, exact: true }) })
    .locator('input[type="file"]');

/** Wait for an API call and return its parsed JSON body. */
export async function apiResponse<T = Record<string, unknown>>(
  page: Page,
  method: string,
  pathPattern: RegExp,
  action: () => Promise<unknown>,
): Promise<{ status: number; body: T }> {
  const [res] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === method && r.url().startsWith(E2E.apiURL) && pathPattern.test(new URL(r.url()).pathname),
    ),
    action(),
  ]);
  let body = {} as T;
  try {
    body = (await res.json()) as T;
  } catch {
    /* empty body */
  }
  return { status: res.status(), body };
}
