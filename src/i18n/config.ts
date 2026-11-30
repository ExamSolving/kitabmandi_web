/**
 * Locale settings shared by server code, the proxy and client components (no server-only imports).
 * URLs are /en/... and /hi/...; src/proxy.ts sends "/" and other unprefixed paths to the right one.
 */
export const locales = ["en", "hi"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** Remembers the visitor's language choice; read by src/proxy.ts. */
export const LOCALE_COOKIE = "km-lang";

export const localeSettings: Record<
  Locale,
  { htmlLang: string; ogLocale: string; intl: string; nativeName: string; shortName: string }
> = {
  en: { htmlLang: "en-IN", ogLocale: "en_IN", intl: "en-IN", nativeName: "English", shortName: "EN" },
  hi: { htmlLang: "hi-IN", ogLocale: "hi_IN", intl: "hi-IN", nativeName: "हिन्दी", shortName: "हि" },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return value !== undefined && value !== null && (locales as readonly string[]).includes(value);
}

/**
 * Prefixes a site path with a locale: ("hi", "/") → "/hi", ("hi", "/privacy") → "/hi/privacy",
 * ("en", "/#faq") → "/en#faq", ("en", "/privacy#delete-account") → "/en/privacy#delete-account".
 */
export function localizePath(locale: Locale, path = "/"): string {
  if (path === "/" || path === "") return `/${locale}`;
  if (path.startsWith("/#")) return `/${locale}${path.slice(1)}`;
  return `/${locale}${path}`;
}

/** Same page in another language: "/en/privacy" → "/hi/privacy". */
export function switchLocalePath(pathname: string, target: Locale): string {
  const segments = pathname.split("/");
  if (isLocale(segments[1])) {
    segments[1] = target;
  } else {
    segments.splice(1, 0, target);
  }
  const path = segments.join("/");
  return path.endsWith("/") && path.length > 1 ? path.slice(0, -1) : path;
}

/**
 * hreflang links for a page: one per language, plus x-default pointing at the unprefixed path,
 * which sends visitors to their own language (see src/proxy.ts).
 */
export function languageAlternates(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((locale) => [locale, localizePath(locale, path)])),
    "x-default": path,
  };
}

/** The language the switcher offers on a page in `locale`. */
export function otherLocale(locale: Locale): Locale {
  return locale === "en" ? "hi" : "en";
}

/** Replaces {name} placeholders, e.g. interpolate("Android {version}", { version: "6.0" }). */
export function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
