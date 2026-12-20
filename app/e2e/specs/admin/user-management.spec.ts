import fs from "node:fs";
import * as XLSX from "xlsx";
import { test, expect, signedInAs } from "../../fixtures";

test.use(signedInAs("admin"));

test.describe("user management", () => {
  test("Download Excel exports every platform user", async ({ page, api }) => {
    // what the API says: the export must contain all of them, across every page
    const listRes = await api.get("/api/v1/admin/users", { params: { page: 1, page_size: 1 } });
    expect(listRes.ok()).toBeTruthy();
    const total: number = (await listRes.json()).meta?.total ?? -1;

    await page.goto("/admin/user-management");
    const button = page.getByRole("button", { name: /Download Excel/ });
    await expect(button).toBeEnabled();

    const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
    expect(download.suggestedFilename()).toMatch(/^biggift-users-\d{4}-\d{2}-\d{2}\.xlsx$/);

    const wb = XLSX.read(fs.readFileSync(await download.path()), { type: "buffer" });
    expect(wb.SheetNames).toEqual(["Users"]);
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets.Users);
    expect(Object.keys(rows[0])).toEqual(["ID", "Name", "Email", "Company", "Role", "Status", "Joined on"]);
    if (total >= 0) expect(rows.length).toBe(total);
    for (const row of rows) {
      expect(String(row.Email)).toContain("@");
      expect(["Active", "Suspended", "Pending"]).toContain(row.Status);
    }
  });
});
