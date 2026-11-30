"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { getTheme, setTheme, subscribeTheme, syncThemeColor, type Theme } from "@/lib/theme";

import { iconButtonNeutral, iconButtonShape } from "./icon-button";

type ThemeToggleProps = {
  /** Server-rendered icons, passed in so no icon data ships in this client bundle. */
  lightIcon: ReactNode;
  darkIcon: ReactNode;
  /** Accessible names from the dictionary: before hydration, and for switching to each theme. */
  labels: { toggle: string; toLight: string; toDark: string };
  className?: string;
};

const getServerTheme = (): Theme | null => null;

/**
 * Switches the whole site between the light and dark themes (the data-theme attribute on <html>).
 * The icon is chosen in CSS from that attribute, so it is right on the first paint;
 * the label updates once the component hydrates.
 */
export function ThemeToggle({ lightIcon, darkIcon, labels, className }: ThemeToggleProps) {
  const theme = useSyncExternalStore<Theme | null>(subscribeTheme, getTheme, getServerTheme);

  useEffect(() => {
    if (theme) syncThemeColor(theme);
  }, [theme]);

  const label = theme === null ? labels.toggle : theme === "dark" ? labels.toLight : labels.toDark;

  return (
    <button
      type="button"
      onClick={() => setTheme(getTheme() === "dark" ? "light" : "dark")}
      aria-label={label}
      title={label}
      className={cn("inline-flex", iconButtonShape, iconButtonNeutral, className)}
    >
      <span className="block dark:hidden">{darkIcon}</span>
      <span className="hidden dark:block">{lightIcon}</span>
    </button>
  );
}
