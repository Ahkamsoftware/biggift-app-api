/**
 * Settings for the end-to-end suite.
 *
 * Values come from the process environment, then from `e2e/.env` (gitignored).
 * Copy `e2e/.env.example` to `e2e/.env` and fill in the local test accounts.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

function loadDotEnv(file: string): Record<string, string> {
  if (!fs.existsSync(file)) return {};
  const out: Record<string, string> = {};
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const fileEnv = loadDotEnv(path.join(here, ".env"));
const get = (key: string, fallback = "") => process.env[key] ?? fileEnv[key] ?? fallback;

export type Role = "admin" | "vendor" | "customer" | "employee";

export const E2E = {
  /** the web app under test */
  baseURL: get("E2E_BASE_URL", "http://localhost:5173").replace(/\/+$/, ""),
  /** the API the web app talks to */
  apiURL: get("E2E_API_URL", "http://localhost:8001").replace(/\/+$/, ""),
  /** start `npm run dev` when nothing is listening on baseURL */
  startDevServer: get("E2E_START_DEV_SERVER", "true") !== "false",
  accounts: {
    admin: { email: get("E2E_ADMIN_EMAIL"), password: get("E2E_ADMIN_PASSWORD") },
    vendor: { email: get("E2E_VENDOR_EMAIL"), password: get("E2E_VENDOR_PASSWORD") },
    customer: { email: get("E2E_CUSTOMER_EMAIL"), password: get("E2E_CUSTOMER_PASSWORD") },
    employee: { email: get("E2E_EMPLOYEE_EMAIL"), password: get("E2E_EMPLOYEE_PASSWORD") },
  } satisfies Record<Role, { email: string; password: string }>,
  /**
   * API paths (regex, comma-separated) whose 5xx is expected in this environment,
   * e.g. integrations that aren't configured locally. Other 5xx fail the test.
   */
  ignoreApi5xx: get("E2E_IGNORE_API_5XX", "^/api/v1/public/google-reviews$")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => new RegExp(s)),
  /** where each role's signed-in browser state is saved by global-setup */
  authDir: path.join(here, ".auth"),
  fixturesDir: path.join(here, "fixtures"),
};

export const LOGIN_ENDPOINTS: Record<Role, string> = {
  admin: "/api/v1/auth/admin/login",
  vendor: "/api/v1/auth/vendor/login",
  employee: "/api/v1/auth/employee/login",
  customer: "/api/v1/auth/login",
};

export const authFile = (role: Role) => path.join(E2E.authDir, `${role}.json`);
export const hasAccount = (role: Role) => !!(E2E.accounts[role].email && E2E.accounts[role].password);
