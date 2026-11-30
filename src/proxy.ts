import { NextResponse, type NextRequest } from "next/server";

import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "@/i18n/config";

/**
 * Sends paths without a language prefix ("/", "/privacy", old links) to the same page in the
 * visitor's language: the one they last picked (km-lang cookie), else the first supported
 * language in their browser's Accept-Language header, else English.
 *
 * Pages under /en and /hi, Next.js internals and files never run this (see `config.matcher`),
 * so prerendered pages are served straight from the cache.
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${url.pathname === "/" ? "" : url.pathname}`;

  const response = NextResponse.redirect(url, 307);
  // The target depends on these request headers; never cache one visitor's redirect for another.
  response.headers.set("Vary", "Cookie, Accept-Language");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function preferredLocale(request: NextRequest): Locale {
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  return localeFromAcceptLanguage(request.headers.get("accept-language")) ?? defaultLocale;
}

/** "hi-IN,hi;q=0.9,en-US;q=0.8" → "hi": the supported language with the highest weight, in header order on ties. */
function localeFromAcceptLanguage(header: string | null): Locale | null {
  if (!header) return null;

  const ranked = header
    .split(",")
    .map((entry, index) => {
      const [tag = "", ...params] = entry.trim().split(";");
      const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
      const weight = q === undefined ? 1 : Number.parseFloat(q.slice(2));
      return { language: tag.trim().toLowerCase().split("-")[0], weight: Number.isNaN(weight) ? 0 : weight, index };
    })
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);

  for (const { language } of ranked) {
    if (isLocale(language)) return language;
  }
  return null;
}

export const config = {
  // Everything except: paths already starting with a language (keep in step with `locales` in
  // src/i18n/config.ts), Next.js internals, and files (paths with a dot, e.g. /robots.txt,
  // /sitemap.xml, /icons.svg, /favicon.ico, /icons/icon-512.png).
  matcher: ["/((?!(?:en|hi)(?:/|$)|_next/|.*\\.).*)"],
};
