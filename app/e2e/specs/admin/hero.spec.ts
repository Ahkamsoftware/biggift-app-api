/**
 * Admin → Hero Section, and what customers then see. The settings are one shared
 * record, so these run one after another and put the published version back.
 */
import type { APIRequestContext, Browser, FrameLocator, Page } from "@playwright/test";
import { test, expect, signedInAs, apiResponse, fixtureFile, lastToast } from "../../fixtures";
import { E2E, authFile } from "../../env";
import fs from "node:fs";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the hero document is free-form JSON here
type Doc = any;

test.describe.configure({ mode: "serial" });
test.use(signedInAs("admin"));

const ADMIN = "/api/v1/admin/hero";
type State = { draft: Doc; published: Doc; defaults: Doc; revision: number };

let original: State | null = null;

const state = async (api: APIRequestContext): Promise<State> => (await api.get(ADMIN)).json();

/** Put a document in place and (by default) publish it, through the API. */
async function put(api: APIRequestContext, document: unknown, publish = true) {
  const saved = await api.put(`${ADMIN}/draft`, { data: { document, revision: (await state(api)).revision } });
  expect(saved.ok(), await saved.text()).toBeTruthy();
  if (publish) {
    const res = await api.post(`${ADMIN}/publish`, { data: { revision: (await saved.json()).revision } });
    expect(res.ok(), await res.text()).toBeTruthy();
  }
}

async function adminApi(playwright: typeof import("playwright-core")) {
  const saved = JSON.parse(fs.readFileSync(authFile("admin"), "utf8"));
  const token = saved.origins[0].localStorage.find((i: { name: string }) => i.name === "biggift-token").value;
  return playwright.request.newContext({ baseURL: E2E.apiURL, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
}

test.beforeAll(async ({ playwright }) => {
  if (!fs.existsSync(authFile("admin"))) return;
  const api = await adminApi(playwright);
  original = await state(api);
  await api.dispose();
});

test.afterAll(async ({ playwright }) => {
  if (!original) return;
  const api = await adminApi(playwright);
  await put(api, original.published ?? original.defaults);
  await put(api, original.draft, false);
  await api.dispose();
});

// every test starts from the built-in content, published
test.beforeEach(async ({ api }) => {
  await put(api, (await state(api)).defaults);
});

/** What a signed-out visitor gets. */
async function visitor(browser: Browser, check: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ baseURL: E2E.baseURL, storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  await page.goto("/");
  await check(page);
  await context.close();
}
const shows = (version: string) => async (page: Page) => expect(page.locator("[data-hero-version]")).toHaveAttribute("data-hero-version", version);

async function open(page: Page) {
  await page.goto("/admin/hero-section");
  await expect(page.getByRole("heading", { name: "Hero Section" })).toBeVisible();
}
const mockup = (page: Page): FrameLocator => page.frameLocator('iframe[title="Hero mockup"]');

async function publish(page: Page) {
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  const res = await apiResponse(page, "POST", /\/admin\/hero\/publish$/, () => page.getByRole("alertdialog").getByRole("button", { name: "Publish" }).click());
  expect(res.status, "publish").toBe(200);
  await expect(page.getByTestId("hero-state")).toHaveText("Live");
}

test("the sidebar leads to the page, and one chosen version goes live", async ({ page, browser }) => {
  await page.goto("/admin/dashboard");
  await page.getByRole("button", { name: "Hero Section" }).click();
  await expect(page).toHaveURL(/hero-section/);
  await expect(page.getByTestId("hero-state")).toHaveText("Live");

  await page.getByRole("radio", { name: /V7 · Big type/ }).check();
  await expect(page.getByTestId("hero-state")).toHaveText("Unsaved changes");
  await visitor(browser, shows("current"));
  await publish(page);
  await visitor(browser, shows("type"));
});

test("text and pictures edited on the mockup stay private until published", async ({ page, browser }) => {
  await open(page);
  await page.getByRole("tab", { name: "Versions" }).click();
  const frame = mockup(page);

  await frame.locator('[data-hero-text="title"]').click();
  await frame.getByLabel("Headline", { exact: true }).fill("E2E mockup headline");
  await frame.getByRole("button", { name: "Done" }).click();
  await expect(page.locator('[id="hero-title"]')).toHaveValue("E2E mockup headline");

  const chooser = page.waitForEvent("filechooser");
  await frame.locator('[data-hero-image="image"]').click();
  const uploaded = await apiResponse<{ url: string }>(page, "POST", /\/admin\/hero\/images$/, async () => (await chooser).setFiles(fixtureFile("square.jpg")));
  expect(uploaded.status).toBe(201);
  await expect(frame.locator('[data-hero-image="image"]')).toHaveAttribute("src", uploaded.body.url);

  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByTestId("hero-state")).toHaveText("Saved draft, not published");
  await visitor(browser, async (v) => expect(v.getByRole("heading", { level: 1 })).toContainText("Premium Custom"));

  await page.reload();
  await page.getByRole("tab", { name: "Versions" }).click();
  await expect(page.locator('[id="hero-title"]')).toHaveValue("E2E mockup headline");
  await publish(page);
  await visitor(browser, async (v) => {
    await expect(v.getByRole("heading", { level: 1 })).toContainText("E2E mockup headline");
    const picture = v.locator(`img[src="${uploaded.body.url}"]`);
    await expect(picture).toBeVisible();
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });
});

test("the side panel edits lists, and every design has a working mockup", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "Versions" }).click();
  for (const label of ["V1 · Classic", "V2 · Build your box", "V3 · Unwrap", "V5 · Branding press", "V6 · Ask BIGGY", "V7 · Big type", "V8 · Milestones", "V9 · Spotlight"]) {
    await page.getByRole("button", { name: label }).click();
    await expect(mockup(page).locator("[data-hero-text]").first()).toBeVisible();
  }
  // a step that is not on screen appears when its field is focused
  await page.getByRole("button", { name: "V8 · Milestones" }).click();
  await page.locator('[id="hero-stops.3.title"]').fill("E2E fifth year");
  await expect(mockup(page).getByText("E2E fifth year")).toBeVisible();
  await page.getByRole("button", { name: "Add stop" }).click();
  await expect(page.getByRole("button", { name: "Add stop" })).toHaveCount(0); // six is the limit
  await page.getByRole("button", { name: "Phone" }).click();
  await expect(mockup(page).getByText("E2E fifth year")).toBeVisible();
});

test("rotation: chosen versions, in the chosen order, per reload and by time", async ({ page, browser }) => {
  await open(page);
  await page.getByRole("radio", { name: /Rotate versions/ }).check();
  for (const label of ["Classic", "Unwrap", "Branding press", "Ask BIGGY", "Milestones", "Spotlight"]) {
    await page.getByRole("checkbox", { name: `Include ${label}` }).click();
  }
  await page.getByRole("button", { name: "Move Big type up" }).click();
  await expect(page.getByRole("status").first()).toContainText("Big type → Build your box");
  await publish(page);
  await visitor(browser, async (v) => {
    await shows("type")(v);
    await v.reload();
    await shows("box")(v);
  });

  await page.getByRole("radio", { name: /After a set time/ }).check();
  await page.getByLabel("How often").fill("2");
  await publish(page);
  await visitor(browser, async (v) => {
    await shows("type")(v);
    await v.reload();
    await shows("type")(v); // same for everyone until two days pass
  });
});

test("seasonal banners: a running season, a designed banner and the date preview", async ({ page, browser }) => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  await open(page);
  await page.getByRole("radio", { name: /Seasonal banners/ }).check();
  await page.getByRole("tab", { name: "Seasonal banners" }).click();
  await page.getByLabel("Starts").fill(today);
  await page.getByLabel("Ends").fill(today);
  await page.locator('[id="hero-title"]').fill("E2E Diwali headline");
  await publish(page);
  await visitor(browser, async (v) => {
    await expect(v.getByRole("heading", { level: 2, name: "E2E Diwali headline" })).toBeVisible();
    await expect(v.getByRole("button", { name: "Next banner" })).toHaveCount(0); // only this season's one slide
  });

  await page.getByLabel("Preview a date").fill("2030-01-01");
  await expect(page.getByText(/On 2030-01-01: 3 banner/)).toBeVisible();
  await page.getByRole("button", { name: "Back to editing" }).click();

  // a second banner made from uploaded artwork
  await page.getByRole("button", { name: "Designed banner" }).click();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Publish" }).click();
  await expect(lastToast(page)).toContainText("add the desktop banner image");
  await apiResponse(page, "POST", /\/admin\/hero\/images$/, () => page.getByLabel("Upload Desktop banner").setInputFiles(fixtureFile("banner-desktop.png")));
  await page.getByLabel("What the banner says (for screen readers)").fill("E2E designed banner");
  await publish(page);
  await visitor(browser, async (v) => {
    await v.getByRole("button", { name: "Show banner 2" }).click();
    await expect(v.getByRole("img", { name: "E2E designed banner" })).toBeVisible();
  });
});

test("an empty headline blocks publishing", async ({ page, browser }) => {
  await open(page);
  await page.getByRole("tab", { name: "Versions" }).click();
  await page.locator('[id="hero-title"]').fill("");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Publish" }).click();
  await expect(lastToast(page)).toContainText("current.title is empty");
  await visitor(browser, async (v) => expect(v.getByRole("heading", { level: 1 })).toContainText("Premium Custom"));
});

test("an earlier publish can be restored, then published again", async ({ page, api, browser }) => {
  const { defaults } = await state(api);
  await put(api, { ...defaults, single: { version: "box" } });
  await put(api, { ...defaults, single: { version: "type" } });
  await open(page);
  await page.getByRole("button", { name: "History" }).click();
  const rows = page.getByRole("dialog").getByRole("listitem");
  await rows.nth(1).getByRole("button", { name: "Restore" }).click();
  await expect(page.getByTestId("hero-state")).toHaveText("Saved draft, not published");
  await expect(page.getByRole("radio", { name: /V2 · Build your box/ })).toBeChecked();
  await visitor(browser, shows("type"));
  await publish(page);
  await visitor(browser, shows("box"));
});

test("a second admin's save is not silently overwritten", async ({ page, api }) => {
  await open(page);
  const { defaults } = await state(api);
  await put(api, { ...defaults, single: { version: "box" } }, false); // someone else saves
  await page.getByRole("radio", { name: /V7 · Big type/ }).check();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(lastToast(page)).toContainText("Changed by someone else");
  expect((await state(api)).draft.single.version).toBe("box");
});
