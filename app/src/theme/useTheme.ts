import { createContext, useContext } from "react";
import type { Theme } from "./theme";

export interface ThemeContextValue {
  /** The theme in effect on themed routes (stored choice, else the device setting). */
  theme: Theme;
  /** True when the current route supports dark mode. */
  themed: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
