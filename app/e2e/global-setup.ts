/**
 * Runs once before the suite: checks the API is up, then signs in each role that
 * has credentials and saves its browser state (the app keeps the session in
 * localStorage), so specs start already signed in.
 */
import fs from "node:fs";
import { request, type APIRequestContext, type FullConfig } from "@playwright/test";
import { E2E, LOGIN_ENDPOINTS, authFile, hasAccount, type Role } from "./env";

/** A cheap authenticated call per role, to check a saved token still works. */
const SESSION_CHECK: Record<Role, string> = {
  admin: "/api/v1/admin/categories",
  vendor: "/api/v1/vendor/me",
  customer: "/api/v1/customer/profile/me",
  employee: "/api/v1/customer/profile/me",
};

/** Seconds until the saved access token expires (0 when missing or unreadable). */
function savedTokenLifetime(file: string): number {
  try {
    const state = JSON.parse(fs.readFileSync(file, "utf8"));
    const token: string = state.origins[0].localStorage.find((i: { name: string }) => i.name === "biggift-token").value;
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    return Math.max(0, payload.exp - Date.now() / 1000);
  } catch {
    return 0;
  }
}

/** Log in; on 429 (the API rate-limits logins) wait as told, up to a minute, and retry once. */
async function login(api: APIRequestContext, role: Role) {
  for (let attempt = 1; ; attempt++) {
    const res = await api.post(LOGIN_ENDPOINTS[role], { data: E2E.accounts[role] });
    if (res.status() !== 429 || attempt === 2) return res;
    const wait = Math.min(Number(res.headers()["retry-after"]) || 30, 60);
    console.warn(`[e2e] ${role} login rate-limited, retrying in ${wait}s`);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

export default async function globalSetup(_config: FullConfig) {
  const api = await request.newContext({ baseURL: E2E.apiURL });
  try {
    const health = await api.get("/health/live").catch(() => null);
    if (!health || !health.ok()) {
      throw new Error(
        `The API is not reachable at ${E2E.apiURL}. Start it (docker compose up -d) or set E2E_API_URL.`,
      );
    }

    fs.mkdirSync(E2E.authDir, { recursive: true });
    for (const role of Object.keys(LOGIN_ENDPOINTS) as Role[]) {
      const file = authFile(role);
      if (!hasAccount(role)) {
        fs.rmSync(file, { force: true });
        console.warn(`[e2e] No ${role} account configured (E2E_${role.toUpperCase()}_EMAIL/PASSWORD): its specs will be skipped.`);
        continue;
      }
      // reuse the saved sign-in while it has time left: fewer logins, no rate limiting
      if (savedTokenLifetime(file) > 10 * 60) {
        const token = JSON.parse(fs.readFileSync(file, "utf8")).origins[0].localStorage[0].value;
        const check = await api.get(SESSION_CHECK[role], { headers: { Authorization: `Bearer ${token}` } });
        if (check.ok()) continue; // still valid (not revoked by a logout)
      }
      fs.rmSync(file, { force: true });
      const res = await login(api, role);
      if (!res.ok()) {
        throw new Error(`[e2e] ${role} login failed with HTTP ${res.status()}. Check E2E_${role.toUpperCase()}_EMAIL/PASSWORD.`);
      }
      const body = await res.json();
      const data = body.data ?? body;
      const state = {
        cookies: [],
        origins: [
          {
            origin: E2E.baseURL,
            localStorage: [
              { name: "biggift-token", value: data.access_token },
              { name: "biggift-refresh-token", value: data.refresh_token ?? "" },
              { name: "biggift-role", value: role },
            ],
          },
        ],
      };
      fs.writeFileSync(file, JSON.stringify(state, null, 2));
    }
  } finally {
    await api.dispose();
  }
}
