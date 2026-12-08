/**
 * Single source of truth for the signed-in session.
 *
 * Only one session exists at a time: signing in as another role replaces it,
 * so a stale customer token can never be sent with admin requests.
 *
 * Storage keys (localStorage):
 *   biggift-token          access token
 *   biggift-refresh-token  refresh token
 *   biggift-role           which portal the tokens belong to
 */

export type Role = "admin" | "vendor" | "employee" | "customer";

const TOKEN_KEY = "biggift-token";
const REFRESH_KEY = "biggift-refresh-token";
const ROLE_KEY = "biggift-role";

/** Keys written by older versions of the app. Cleared on logout and on load. */
const LEGACY_KEYS = [
  "access_token",
  "refresh_token",
  "auth_token",
  "auth_user",
  "token",
  "biggift-normal-user",
];

const ROLES: Role[] = ["admin", "vendor", "employee", "customer"];

export const LOGIN_PATHS: Record<Role, string> = {
  admin: "/login/admin",
  vendor: "/login/client-admin",
  employee: "/login/employee",
  customer: "/login/normal",
};

export const HOME_PATHS: Record<Role, string> = {
  admin: "/admin/dashboard",
  vendor: "/client-admin/dashboard",
  employee: "/client-employee/dashboard",
  customer: "/profile",
};

export const REFRESH_ENDPOINTS: Record<Role, string> = {
  admin: "/api/v1/auth/admin/refresh",
  vendor: "/api/v1/auth/vendor/refresh",
  employee: "/api/v1/auth/employee/refresh",
  customer: "/api/v1/auth/refresh",
};

export const LOGOUT_ENDPOINTS: Record<Role, string> = {
  admin: "/api/v1/auth/admin/logout",
  vendor: "/api/v1/auth/vendor/logout",
  employee: "/api/v1/auth/employee/logout",
  customer: "/api/v1/auth/logout",
};

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // Safari private mode / blocked storage
  }
}

export interface Session {
  role: Role | null;
  token: string;
  refreshToken: string | null;
}

export function getSession(): Session | null {
  const s = storage();
  const token = s?.getItem(TOKEN_KEY);
  if (!s || !token) return null;
  const role = s.getItem(ROLE_KEY) as Role | null;
  return {
    role: role && ROLES.includes(role) ? role : null,
    token,
    refreshToken: s.getItem(REFRESH_KEY),
  };
}

export const getAccessToken = (): string | null => getSession()?.token ?? null;
export const getRole = (): Role | null => getSession()?.role ?? null;

export function setSession(role: Role, token: string, refreshToken?: string | null) {
  const s = storage();
  if (!s) return;
  clearSession();
  s.setItem(TOKEN_KEY, token);
  s.setItem(ROLE_KEY, role);
  if (refreshToken) s.setItem(REFRESH_KEY, refreshToken);
}

/** Replace tokens after a refresh, keeping the role. */
export function updateTokens(token: string, refreshToken?: string | null) {
  const s = storage();
  if (!s) return;
  s.setItem(TOKEN_KEY, token);
  if (refreshToken) s.setItem(REFRESH_KEY, refreshToken);
}

/** Remove every auth key. Leaves cart, wishlist and other app data alone. */
export function clearSession() {
  const s = storage();
  if (!s) return;
  [TOKEN_KEY, REFRESH_KEY, ROLE_KEY, ...LEGACY_KEYS].forEach((k) => s.removeItem(k));
}

/**
 * Remove tokens left by older builds that have no recorded role, and the
 * client-side demo session. Those users sign in again once.
 */
export function migrateLegacySession() {
  const s = storage();
  if (!s) return;
  const token = s.getItem(TOKEN_KEY);
  const fakeToken = token?.startsWith("static-");
  if (token && !fakeToken && !s.getItem(ROLE_KEY) && s.getItem("biggift-normal-user")) {
    // Older customer logins stored this profile key; keep them signed in.
    s.setItem(ROLE_KEY, "customer");
  }
  if (fakeToken || (token && !s.getItem(ROLE_KEY))) {
    clearSession();
    return;
  }
  // Keep the cached customer profile if this is a customer session.
  LEGACY_KEYS.filter((k) => !(k === "biggift-normal-user" && s.getItem(ROLE_KEY) === "customer"))
    .forEach((k) => s.removeItem(k));
}

/** Only same-site relative paths are allowed as a post-login destination. */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

const PORTAL_PREFIX: Partial<Record<Role, string>> = {
  admin: "/admin",
  vendor: "/client-admin",
  employee: "/client-employee",
};

/**
 * Where to send a user right after login: the `?next=` page if it belongs to
 * their portal (customers: any public page), otherwise the portal home.
 */
export function postLoginPath(role: Role, search: string = typeof window !== "undefined" ? window.location.search : ""): string {
  const next = safeNextPath(new URLSearchParams(search).get("next"));
  if (next) {
    const prefix = PORTAL_PREFIX[role];
    const inOtherPortal = Object.values(PORTAL_PREFIX).some(
      (p) => p !== prefix && (next === p || next.startsWith(p + "/"))
    );
    if (prefix ? next === prefix || next.startsWith(prefix + "/") : !inOtherPortal) return next;
  }
  return HOME_PATHS[role];
}

export function loginUrl(role: Role, next?: string) {
  const path = LOGIN_PATHS[role];
  const safe = safeNextPath(next);
  return safe ? `${path}?next=${encodeURIComponent(safe)}` : path;
}

/** Fired when the session can no longer be refreshed. App listens and redirects. */
export const SESSION_EXPIRED_EVENT = "biggift:session-expired";
