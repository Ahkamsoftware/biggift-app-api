# End-to-end tests (Playwright)

Browser tests for the BigGift web app, run against a local API.

## Run

```bash
cd app
cp e2e/.env.example e2e/.env     # once; fill in the test accounts
npm run test:e2e                  # whole suite (starts the Vite dev server if it isn't running)
npx playwright test e2e/specs/admin/banners.spec.ts   # one file
npm run test:e2e:ui               # interactive runner
npm run test:e2e:report           # open the last HTML report
```

You need:
- the API on `E2E_API_URL` (default `http://localhost:8001`). Global setup checks `/health/live` and stops with a clear message if the API is down.
- test accounts in `e2e/.env`. A role without an account skips its specs instead of failing them.

Playwright is pinned to **1.61.1** to match the browsers already installed (chromium 1228, webkit 2311). If you upgrade it, run `npx playwright install chromium webkit` too.

## Layout

| Path | What it is |
|---|---|
| `playwright.config.ts` | projects: `desktop` (Chrome 1440×900) runs everything; `mobile` (iPhone 13, WebKit) runs `specs/public` |
| `e2e/env.ts` | settings from the environment and `e2e/.env` |
| `e2e/global-setup.ts` | signs each role in once through the API and saves the session to `e2e/.auth/<role>.json`. A saved session is reused while it has more than 10 minutes left, because the API allows only 5 logins a minute |
| `e2e/fixtures.ts` | `test`/`expect` to import in specs, plus helpers |
| `e2e/data.ts` | test data set up through the API |
| `e2e/fixtures/` | upload files (images, a 3-page PDF, a non-PDF) |
| `e2e/specs/<area>/` | the tests: `public`, `auth`, `admin` |

## Writing a spec

```ts
import { test, expect, signedInAs, uniqueName, apiResponse } from "../../fixtures";
import { deleteIfExists } from "../../data";

test.use(signedInAs("admin"));            // start signed in; leave out to start signed out

test("creates a thing", async ({ page, api, cleanup }) => {
  const name = uniqueName("Thing");      // "E2E Thing <stamp>"
  const res = await apiResponse<{ id: number }>(page, "POST", /\/admin\/things$/, () => page.getByRole("button", { name: "Save" }).click());
  cleanup("delete thing", () => deleteIfExists(api, `/api/v1/admin/things/${res.body.id}`));
});
```

Every test automatically fails if the page throws an uncaught error or any API call returns a 5xx. Expected 5xx paths go in `E2E_IGNORE_API_5XX`; locally that is Google reviews, which aren't configured. A spec that expects a server error can set `test.use({ failOnServerErrors: false })`.

Helpers in `fixtures.ts`:
- `api`: an API client signed in as the admin, for setup, checks and cleanup.
- `cleanup(label, fn)`: undo steps, run in reverse order after the test, pass or fail.
- `apiResponse(page, method, pathRegex, action)`: runs the action and returns the matching response's status and JSON.
- `lastToast(page)`: the newest toast.
- `imageInput(scope, heading)`: the hidden file input of an admin image-upload box.
- `uniqueName(label)`, `fixtureFile(name)`.

Selectors: prefer roles, labels and placeholders over CSS classes. Scope to the open dialog, because the footer's newsletter form also has an email field.

## Test data

- Records a test creates are named `E2E …` and deleted through the API by `cleanup`.
- Two records can't be deleted (the API has no endpoint for them), so they are created once and reused:
  - the product **E2E Fixture Product**: `ensureFixtureProduct()` resets it to a known published state;
  - the catalogue category **E2E Catalogue Category**.
- The suite never touches records it didn't create.
- The wrong-password test uses an email that doesn't exist. Repeated wrong passwords for a real account lock it for 15 minutes.

## Coverage so far

| Spec | Checks |
|---|---|
| `public/smoke` | home page, navigation to About Us / Our Story, sister-brand logos, `/about` redirect, 404 page (desktop and mobile) |
| `auth/admin-login` | empty form, invalid email, wrong credentials, valid login, signed-out redirect |
| `admin/user-management` | Download Excel contains every user, with the right columns |
| `admin/products` | a live product is locked until unpublished; step-1 save keeps the variants (the foreign-key regression) |
| `admin/banners` | 3-step create with images, end-before-start date refused, edit prefill and rename |
| `admin/blogs` | 3-step create, images, always-active schedule, edit prefill (target page, content, images) and rename |
| `admin/catalogue` | inline validation, non-PDF rejected, create with a PDF that is served, edit shows the current file |

Next to add: themes, the client-admin (vendor) portal, and the customer storefront flows.
