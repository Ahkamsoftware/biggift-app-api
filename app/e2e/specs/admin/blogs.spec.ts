import type { Page } from "@playwright/test";
import { test, expect, signedInAs, uniqueName, fixtureFile, lastToast, apiResponse, imageInput } from "../../fixtures";
import { deleteIfExists } from "../../data";

test.use(signedInAs("admin"));

const dialog = (page: Page) => page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: /Blog$/ }) });

type Blog = {
  id: number;
  title: string;
  target: { page: string } | null;
  media: { desktop_banner: string | null; mobile_banner: string | null; thumbnail: string | null } | null;
  schedule: { always_active: boolean; is_active: boolean } | null;
};

test.describe("blogs", () => {
  test("create in three steps, then edit shows the saved details", async ({ page, api, cleanup }) => {
    const title = uniqueName("Blog");
    await page.goto("/admin/content-management");
    await page.getByRole("button", { name: "Blogs", exact: true }).click();
    await page.getByRole("button", { name: "+ Add New Blog" }).click();
    const d = dialog(page);
    await expect(d.getByRole("heading", { name: "Add New Blog" })).toBeVisible();
    const next = d.getByRole("button", { name: "Save & Next" });

    // step 1: title and content are required
    await d.getByPlaceholder("Enter Blog Title").fill(title);
    await next.click();
    await expect(lastToast(page)).toContainText("Blog content is required");

    await expect(d.getByRole("combobox")).toHaveText("Landing Page"); // the default
    await d.getByRole("combobox").click();
    await page.getByRole("option", { name: "Home Page", exact: true }).click();
    await d.getByPlaceholder("Type your description here...").fill("Short summary from the end-to-end suite.");
    await d.locator(".ql-editor").fill("Body text written by the end-to-end suite.");
    const created = await apiResponse<{ id: number }>(page, "POST", /\/admin\/blogs\/step-1$/, () => next.click());
    expect(created.status, "blog step 1").toBeLessThan(300);
    const id = created.body.id;
    cleanup("delete blog", () => deleteIfExists(api, `/api/v1/admin/blogs/${id}`));

    // step 2: images
    await imageInput(d, "Desktop Banner (1200 X 400 Px)").setInputFiles(fixtureFile("banner-desktop.png"));
    await imageInput(d, "Mobile Banner (800 X 600 Px)").setInputFiles(fixtureFile("banner-mobile.png"));
    await imageInput(d, "Thumbnail (400 X 260 Px)").setInputFiles(fixtureFile("square.jpg"));
    const media = await apiResponse(page, "PUT", new RegExp(`/admin/blogs/${id}/step-2$`), () => next.click());
    expect(media.status, "blog step 2").toBeLessThan(300);

    // step 3: always active hides the dates
    const always = d.getByRole("switch", { name: "Always active" });
    if ((await always.getAttribute("aria-checked")) !== "true") await always.click();
    await expect(d.locator('input[type="date"]')).toHaveCount(0);
    const finished = await apiResponse(page, "PUT", new RegExp(`/admin/blogs/${id}/step-3$`), () =>
      d.getByRole("button", { name: "Save & Finish" }).click(),
    );
    expect(finished.status, "blog step 3").toBeLessThan(300);
    await expect(d).toBeHidden();

    const saved: Blog = await (await api.get(`/api/v1/admin/blogs/${id}`)).json().then((b) => b.data ?? b);
    expect(saved.target?.page).toBe("home");
    expect(saved.media?.desktop_banner).toBeTruthy();
    expect(saved.media?.mobile_banner).toBeTruthy();
    expect(saved.media?.thumbnail).toBeTruthy();
    expect(saved.schedule?.always_active).toBe(true);

    // the list row shows the target page; edit is prefilled, images included
    const row = page.locator("tr").filter({ hasText: title });
    await expect(row).toContainText("home");
    await row.getByRole("button", { name: "Edit" }).click();
    await expect(d.getByRole("heading", { name: "Edit Blog" })).toBeVisible();
    await expect(d.getByPlaceholder("Enter Blog Title")).toHaveValue(title);
    await expect(d.getByRole("combobox").filter({ hasText: "Home Page" })).toBeVisible();
    await expect(d.locator(".ql-editor")).toContainText("Body text written by the end-to-end suite.");
    await d.getByRole("button", { name: "Image & Media" }).click();
    await expect(d.getByRole("img", { name: "Preview" })).toHaveCount(3);

    // a rename saves as a draft
    await d.getByRole("button", { name: "Content & Targeting" }).click();
    const renamed = `${title} edited`;
    await d.getByPlaceholder("Enter Blog Title").fill(renamed);
    const updated = await apiResponse(page, "PUT", new RegExp(`/admin/blogs/${id}/step-1$`), () =>
      d.getByRole("button", { name: "Mark As Draft" }).click(),
    );
    expect(updated.status, "blog rename").toBeLessThan(300);
    await expect(d).toBeHidden();
    await expect(page.locator("tr").filter({ hasText: renamed })).toBeVisible();
  });
});
