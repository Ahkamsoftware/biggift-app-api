import { defineConfig, devices } from "@playwright/test";
import { E2E } from "./e2e/env";

/**
 * End-to-end tests: `npm run test:e2e` (see e2e/README.md).
 * They need the API running (docker compose up -d in api/) and test accounts in e2e/.env.
 */
export default defineConfig({
  testDir: "./e2e/specs",
  globalSetup: "./e2e/global-setup.ts",
  outputDir: "./e2e/.results",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // admin specs share one database: keep workers low so test data doesn't interfere
  workers: process.env.CI ? 1 : 2,
  reporter: [["list"], ["html", { outputFolder: "./e2e/.report", open: "never" }]],
  use: {
    baseURL: E2E.baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    acceptDownloads: true,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    // the public site also runs on a phone; portal specs are desktop-only
    { name: "mobile", testMatch: /public\/.*\.spec\.ts/, use: { ...devices["iPhone 13"] } },
  ],
  webServer: E2E.startDevServer
    ? {
        command: "npm run dev -- --port 5173 --strictPort",
        url: E2E.baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
      }
    : undefined,
});
