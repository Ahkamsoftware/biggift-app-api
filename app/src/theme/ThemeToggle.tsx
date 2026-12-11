import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "./useTheme";

/** Sun / moon button that switches the login screens and admin portals between light and dark. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const label = dark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      data-theme-toggle
      className={cn(
        "relative inline-flex h-9 w-9 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-full",
        "border border-border bg-card text-foreground shadow-sm transition-colors",
        "hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <Sun
        aria-hidden="true"
        className={cn(
          "h-[18px] w-[18px] transition-all duration-300 motion-reduce:transition-none",
          dark ? "scale-0 -rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100",
        )}
      />
      <Moon
        aria-hidden="true"
        className={cn(
          "absolute h-[18px] w-[18px] transition-all duration-300 motion-reduce:transition-none",
          dark ? "scale-100 rotate-0 opacity-100" : "scale-0 rotate-90 opacity-0",
        )}
      />
    </button>
  );
}

export default ThemeToggle;
