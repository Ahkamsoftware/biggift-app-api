export type Theme = "light" | "dark";

/** localStorage key for the user's explicit choice. Absent = follow the device setting. */
export const THEME_STORAGE_KEY = "biggift-theme";

/**
 * Routes that must always stay light, whatever the user's theme. Empty: the whole site
 * (storefront, logins, portals) follows the theme. If you add a path here, add the same
 * check to the inline script in index.html, which applies the class before React loads so
 * pages never flash white.
 */
export const LIGHT_ONLY_PATH: RegExp | null = null;

export const isThemedPath = (pathname: string) => !LIGHT_ONLY_PATH || !LIGHT_ONLY_PATH.test(pathname);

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
