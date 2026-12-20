import type { Page } from "@playwright/test";
import { test, expect, signedInAs, uniqueName, fixtureFile, lastToast, apiResponse, imageInput } from "../../fixtures";
import { deleteIfExists } from "../../data";

test.use(signedInAs("admin"));

const dialog = (page: Page) => page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: /Banner$/ }) });
const bannerCard = (page: Page, title: string) =>
  page.locator("div.border.rounded-xl").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

type Banner = {
  id: number;
  title: string;
  target_page: string;
  desktop_image_url: string | null;
  mobile_image_url: string | null;
  always_active: boolean;
  start_date: string | null;
  end_date: string | null;
};

test.describe("banners", () => {
  test("create in three steps, then edit", async ({ page, api, cleanup }) => {
    const title = uniqueName("Banner");
    await page.goto("/admin/content-management"); // Banners is the first tab
    await page.getByRole("button", { name: "+ Add New Banner" }).click();
    const d = dialog(page);
    await expect(d.getByRole("heading", { name: "Add New Banner" })).toBeVisible();

    // step 1: content
    const next = d.getByRole("button", { name: "Save & Next" });
    await expect(next).toBeDisabled(); // title and target page are required
    await d.getByPlaceholder("Enter Banner Title").fill(title);
    await d.getByRole("combobox").filter({ hasText: "Select Page" }).click();
    await page.getByRole("option", { name: "Home Page", exact: true }).click();
    await d.getByPlaceholder("Type your description here...").fill("Banner created by the end-to-end suite.");
    const created = await apiResponse<{ id: number }>(page, "POST", /\/admin\/banners\/step-1$/, () => next.click());
    expect(created.status, "banner step 1").toBeLessThan(300);
    const id = created.body.id;
    cleanup("delete banner", () => deleteIfExists(api, `/api/v1/admin/banners/${id}`));

    // step 2: images
    await imageInput(d, "Desktop Banner (1200 X 400 Px)").setInputFiles(fixtureFile("banner-desktop.png"));
    await imageInput(d, "Mobile Banner (800 X 600 Px)").setInputFiles(fixtureFile("banner-mobile.png"));
    const media = await apiResponse(page, "PUT", new RegExp(`/admin/banners/${id}/step-2$`), () => next.click());
    expect(media.status, "banner step 2").toBeLessThan(300);

    // step 3: schedule; an end date before the start date is refused without a request
    const alwaysActive = d.getByRole("switch", { name: "Keep Always Active" });
    if ((await alwaysActive.getAttribute("aria-checked")) === "true") await alwaysActive.click();
    const [start, end] = [d.locator('input[type="date"]').nth(0), d.locator('input[type="date"]').nth(1)];
    await start.fill("2026-03-10");
    await end.fill("2026-03-01");
    let step3Calls = 0;
    page.on("request", (r) => {
      if (r.method() === "PUT" && r.url().endsWith(`/admin/banners/${id}/step-3`)) step3Calls++;
    });
    const finish = d.getByRole("button", { name: "Finish & Publish" });
    await finish.click();
    await expect(lastToast(page)).toContainText("Check the dates");
    expect(step3Calls).toBe(0);
    await expect(d).toBeVisible();

    await end.fill("2026-03-31");
    const scheduled = await apiResponse(page, "PUT", new RegExp(`/admin/banners/${id}/step-3$`), () => finish.click());
    expect(scheduled.status, "banner step 3").toBeLessThan(300);
    await expect(d).toBeHidden();
    await expect(lastToast(page)).toContainText("Banner saved successfully!");

    const saved: Banner = await (await api.get(`/api/v1/admin/banners/${id}`)).json().then((b) => b.data ?? b);
    expect(saved.target_page).toBe("home");
    expect(saved.desktop_image_url).toBeTruthy();
    expect(saved.mobile_image_url).toBeTruthy();
    expect(saved.always_active).toBe(false);
    expect(saved.start_date?.slice(0, 10)).toBe("2026-03-10");
    expect(saved.end_date?.slice(0, 10)).toBe("2026-03-31");

    // the list shows it with its image
    const card = bannerCard(page, title);
    await expect(card.getByRole("img", { name: title })).toBeVisible();

    // edit: the form is prefilled, and a rename saves
    await card.getByRole("button", { name: "Edit" }).click();
    await expect(d.getByRole("heading", { name: "Edit Banner" })).toBeVisible();
    await expect(d.getByPlaceholder("Enter Banner Title")).toHaveValue(title);
    await expect(d.getByRole("combobox").filter({ hasText: "Home Page" })).toBeVisible();
    const renamed = `${title} edited`;
    await d.getByPlaceholder("Enter Banner Title").fill(renamed);
    const updated = await apiResponse(page, "PUT", new RegExp(`/admin/banners/${id}/step-1$`), () =>
      d.getByRole("button", { name: "Save as Draft & Close" }).click(),
    );
    expect(updated.status, "banner rename").toBeLessThan(300);
    await expect(d).toBeHidden();
    await expect(lastToast(page)).toContainText("Draft Saved");
    await expect(bannerCard(page, renamed)).toBeVisible();
  });
});
