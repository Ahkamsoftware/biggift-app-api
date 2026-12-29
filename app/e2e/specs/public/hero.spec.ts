/**
 * The home hero as customers get it. The API answer is faked here so these run
 * alongside anything else without touching the shared settings.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { test, expect } from "../../fixtures";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (file: string) => JSON.parse(fs.readFileSync(path.resolve(here, file), "utf8"));
const defaults = read("../../../src/components/HomeHero/defaults.json");
const IDS = Object.keys(defaults.versions);

const single = (id: string, content: object = defaults.versions[id]) => ({ mode: "single", strategy: null, versions: [id], content: { [id]: content } });
const serve = (page: Page, body: unknown) => page.route("**/api/v1/public/hero", (route) => route.fulfill({ json: body }));
const hero = (page: Page) => page.locator("[data-hero-version]");
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

test("the web app and the API ship the same built-in content", () => {
  expect(defaults).toEqual(read("../../../../api/app/hero/defaults.json"));
});

for (const id of IDS) {
  test(`${id} renders with a heading and no sideways scroll`, async ({ page }) => {
    await serve(page, single(id));
    await page.goto("/");
    await expect(hero(page)).toHaveAttribute("data-hero-version", id);
    await expect(hero(page).getByRole("heading", { level: 1 })).toHaveCount(1);
    await noOverflow(page);
  });
}

test("per-reload rotation moves on each full load, not on in-site navigation", async ({ page }) => {
  await serve(page, { mode: "rotate", strategy: "per_visit", versions: ["box", "type"], content: { box: defaults.versions.box, type: defaults.versions.type } });
  await page.goto("/");
  await expect(hero(page)).toHaveAttribute("data-hero-version", "box");

  // leave the home page inside the app and come back
  await page.evaluate(() => { window.history.pushState({}, "", "/about-us"); window.dispatchEvent(new PopStateEvent("popstate")); });
  await expect(hero(page)).toHaveCount(0);
  await page.goBack();
  await expect(hero(page)).toHaveAttribute("data-hero-version", "box");

  await page.reload();
  await expect(hero(page)).toHaveAttribute("data-hero-version", "type");
  await page.reload();
  await expect(hero(page)).toHaveAttribute("data-hero-version", "box");
});

test("when the API is down the last design is shown, or the first one on a new visit", async ({ page }) => {
  await serve(page, single("type"));
  await page.goto("/");
  await expect(hero(page)).toHaveAttribute("data-hero-version", "type");

  await page.unroute("**/api/v1/public/hero");
  await page.route("**/api/v1/public/hero", (route) => route.abort());
  await page.reload();
  await expect(hero(page)).toHaveAttribute("data-hero-version", "type");

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(hero(page)).toHaveAttribute("data-hero-version", "current");
  await expect(hero(page).getByRole("heading", { level: 1 })).toContainText("Premium Custom");
});

test("edited text shows, empty optional text is hidden, and a broken picture falls back", async ({ page }) => {
  await serve(page, single("current", { ...defaults.versions.current, title: "Edited headline", badge: "", image: "/no-such-picture.webp", imageAlt: "Main picture" }));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Edited headline");
  await expect(page.getByText("Corporate Gifting Made Simple")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Main picture" })).toHaveAttribute("src", defaults.versions.current.image);
});

test("seasonal banners: text and designed slides, arrows and pause", async ({ page }) => {
  const [composed] = defaults.seasonal.seasons[0].slides;
  const artwork = { ...composed, id: "art", layout: "artwork", alt: "Festive artwork", desktopImage: "/lovable-uploads/corp.png", mobileImage: "/images/products/bottle1.jpg", link: "/themes" };
  await serve(page, { mode: "seasonal", slideSeconds: 2, slides: [composed, artwork] });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: composed.title })).toBeVisible();

  // it moves by itself
  await expect(page.getByRole("img", { name: "Festive artwork" })).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "Pause banners" }).click();
  const shown = await page.getByRole("img", { name: "Festive artwork" }).evaluate((img: HTMLImageElement) => img.currentSrc);
  const phone = (page.viewportSize()?.width ?? 0) < 768;
  expect(shown).toContain(phone ? "bottle1.jpg" : "corp.png");

  await page.getByRole("button", { name: "Show banner 1" }).click();
  await expect(page.getByRole("heading", { level: 2, name: composed.title })).toBeVisible();
  await noOverflow(page);
});
