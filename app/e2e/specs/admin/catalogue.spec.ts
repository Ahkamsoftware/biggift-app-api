import type { Page } from "@playwright/test";
import { test, expect, signedInAs, uniqueName, fixtureFile, lastToast, apiResponse } from "../../fixtures";
import { ensureCatalogueCategory, deleteIfExists, FIXTURE_CATALOGUE_CATEGORY } from "../../data";

test.use(signedInAs("admin"));

const dialog = (page: Page) => page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: /Catalogue$/ }) });

async function openCatalogueTab(page: Page) {
  await page.goto("/admin/content-management");
  await page.getByRole("button", { name: "Catalogue", exact: true }).click();
}

async function openAddModal(page: Page) {
  await openCatalogueTab(page);
  await page.getByRole("button", { name: "+ Add New Catalogue" }).click();
  await expect(dialog(page).getByRole("heading", { name: "Add New Catalogue" })).toBeVisible();
}

test.describe("catalogue", () => {
  test.beforeEach(async ({ api }) => {
    await ensureCatalogueCategory(api);
  });

  test("saving an empty form shows inline errors and sends nothing", async ({ page }) => {
    await openAddModal(page);
    let posts = 0;
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().includes("/admin/catalogue")) posts++;
    });
    const d = dialog(page);
    await d.getByRole("button", { name: "Save", exact: true }).click();
    for (const msg of [
      "Enter a catalogue title.",
      "Choose a category.",
      "Enter a price range.",
      "Enter the number of pages.",
      "Choose a publish date.",
      "Enter a meta description.",
      "Upload the catalogue PDF.",
    ]) {
      await expect(d.getByText(msg)).toBeVisible();
    }
    // a draft only needs the title and category
    await d.getByPlaceholder("Enter Catalogue Title").fill("anything");
    await d.getByRole("button", { name: "Mark As Draft" }).click();
    await expect(d.getByText("Enter a catalogue title.")).toHaveCount(0);
    await expect(d.getByText("Choose a category.")).toBeVisible();
    expect(posts).toBe(0);
    await expect(d).toBeVisible();
  });

  test("a file that is not a PDF is rejected", async ({ page }) => {
    await openAddModal(page);
    const d = dialog(page);
    await d.locator('input[type=file][accept*="pdf"]').setInputFiles(fixtureFile("not-a-pdf.txt"));
    await expect(lastToast(page)).toContainText("Not a PDF");
    await expect(d.getByText("not-a-pdf.txt")).toHaveCount(0);
  });

  test("create with a PDF, then edit shows the current file", async ({ page, api, cleanup }) => {
    const title = uniqueName("Catalogue");
    await openAddModal(page);
    const d = dialog(page);

    await d.getByPlaceholder("Enter Catalogue Title").fill(title);
    await d.getByRole("combobox").filter({ hasText: "Select Category" }).click();
    await page.getByRole("option", { name: FIXTURE_CATALOGUE_CATEGORY, exact: true }).click();
    await d.getByPlaceholder("0", { exact: true }).fill("12");
    await d.getByPlaceholder("Eg $50 - $500").fill("$10 - $100");
    await d.getByPlaceholder("Eg: 200").fill("3");
    await d.locator('input[type="date"]').fill("2026-01-15");
    await d.getByPlaceholder("Enter Meta Description for SEO").fill("Catalogue created by the end-to-end suite.");
    await d.locator('input[type=file][accept*="pdf"]').setInputFiles(fixtureFile("catalogue.pdf"));
    await expect(d.getByText("catalogue.pdf")).toBeVisible();

    const created = await apiResponse<{ id: number }>(page, "POST", /\/admin\/catalogue\/$/, () =>
      d.getByRole("button", { name: "Save", exact: true }).click(),
    );
    expect(created.status, "create catalogue").toBeLessThan(300);
    const id = created.body.id ?? (created.body as unknown as { data: { id: number } }).data.id;
    cleanup("delete catalogue", () => deleteIfExists(api, `/api/v1/admin/catalogue/${id}`));

    await expect(d).toBeHidden({ timeout: 20_000 });
    await expect(lastToast(page)).toContainText("Catalogue created successfully!");

    // the API has the PDF, and it is served
    const list = await (await api.get("/api/v1/admin/catalogue/", { params: { search: title } })).json();
    const items: { id: number; file_url?: string; pages?: number }[] = list.data ?? list.items ?? list;
    const saved = items.find((c) => c.id === id);
    expect(saved?.file_url, "file_url after upload").toBeTruthy();
    expect(saved?.pages).toBe(3);
    const pdf = await page.request.get(saved!.file_url!);
    expect(pdf.ok()).toBeTruthy();
    expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");

    // the row shows it; editing shows the current file and doesn't ask for it again
    const row = page.locator("tr").filter({ hasText: title });
    await expect(row.getByRole("link", { name: /PDF Document/ })).toBeVisible();
    await row.getByRole("button", { name: "Edit" }).click();
    await expect(d.getByRole("heading", { name: "Edit Catalogue" })).toBeVisible();
    await expect(d.getByPlaceholder("Enter Catalogue Title")).toHaveValue(title);
    await expect(d.getByRole("link", { name: "View current file" })).toBeVisible();

    await d.getByPlaceholder("Eg $50 - $500").fill("$20 - $200");
    const updated = await apiResponse(page, "PATCH", new RegExp(`/admin/catalogue/${id}$`), () =>
      d.getByRole("button", { name: "Save", exact: true }).click(),
    );
    expect(updated.status, "update catalogue").toBeLessThan(300);
    await expect(d).toBeHidden();
    await expect(row).toContainText("$20 - $200");
  });
});
