/**
 * Light/dark theme. The visitor's choice is saved in localStorage. Until they choose,
 * the site follows the operating-system setting, including live changes.
 * `themeInitScript` runs in <head> before first paint, so there is no flash of the wrong theme.
 * Client-safe: no server-only imports.
 */
export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "km-theme";

/** Browser UI colour (meta theme-color) for each theme; also used by the viewport and manifest. */
export const THEME_COLORS: Record<Theme, string> = {
  light: "#FBF8F2",
  dark: "#09110D",
};

/** Inline, dependency-free twin of resolveInitialTheme(). Without JavaScript the light theme is used. */
export const themeInitScript = `(function(){var d=document.documentElement,s=null;try{s=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}var t=(s==="light"||s==="dark")?s:((window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light");d.setAttribute("data-theme",t)})()`;

const systemDarkQuery = "(prefers-color-scheme: dark)";

export function getStoredTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

/** The theme currently applied to <html>. */
export function getTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

/** Keeps the browser toolbar colour in step with the page theme. */
export function syncThemeColor(theme: Theme): void {
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", THEME_COLORS[theme]);
  }
}

function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  syncThemeColor(theme);
}

/** Pauses CSS transitions so every element changes colour in the same frame. Returns the resume function. */
function suspendTransitions(): () => void {
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(style);
  return () => {
    void window.getComputedStyle(document.body).opacity; // flush styles before re-enabling
    requestAnimationFrame(() => style.remove());
  };
}

/** Applies and remembers the visitor's choice, cross-fading where the View Transitions API exists. */
export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage blocked (private mode): the theme still applies for this visit.
  }

  const resume = suspendTransitions();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduceMotion && typeof document.startViewTransition === "function") {
    document.startViewTransition(() => applyTheme(theme)).finished.then(resume, resume);
  } else {
    applyTheme(theme);
    resume();
  }
}

/**
 * Subscription for useSyncExternalStore: notifies when the theme attribute changes, and
 * follows the operating-system setting for as long as the visitor hasn't picked a theme.
 */
export function subscribeTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const system = window.matchMedia(systemDarkQuery);
  const onSystemChange = () => {
    if (!getStoredTheme()) applyTheme(system.matches ? "dark" : "light");
  };
  system.addEventListener("change", onSystemChange);

  return () => {
    observer.disconnect();
    system.removeEventListener("change", onSystemChange);
  };
}
