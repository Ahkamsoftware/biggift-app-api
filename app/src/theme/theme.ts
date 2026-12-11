export type Theme = "light" | "dark";

/** localStorage key for the user's explicit choice. Absent = follow the device setting. */
export const THEME_STORAGE_KEY = "biggift-theme";

/**
 * Routes that support the dark theme: the four login screens, the password flows they link
 * to, the Super Admin / Client Admin portals, the employee portal and the customer profile. Everything else (the storefront) is always
 * light. Keep in sync with the inline script in index.html, which applies the class before
 * React loads so these pages never flash white.
 */
export const THEMED_PATH = /^\/(login|forgot-password|setup-password|admin|client-admin|client-employee|profile)(\/|$)/;

export const isThemedPath = (pathname: string) => THEMED_PATH.test(pathname);

export function readStoredTheme(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === "dark" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}
