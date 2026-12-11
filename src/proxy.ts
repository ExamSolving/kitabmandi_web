import { NextResponse, type NextRequest } from "next/server";

import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "@/i18n/config";

/**
 * Two jobs, split by path:
 *
 * 1. Admin portal (/admin, /api/admin): an optimistic gate. Without an admin session cookie,
 *    pages redirect to /admin/login and API calls get 401. It only checks that the cookie
 *    exists — the signature, expiry, revocation, disabled flag and staff role are verified
 *    server-side on every page render and every API call (src/server/admin/auth/session.ts).
 *
 * 2. Everything else: sends paths without a language prefix ("/", "/privacy", old links) to the
 *    same page in the visitor's language: the one they last picked (km-lang cookie), else the
 *    first supported language in their browser's Accept-Language header, else English.
 *
 * Pages under /en and /hi, Next.js internals and files never run this (see `config.matcher`),
 * so prerendered pages are served straight from the cache.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) return adminApiGate(request);
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return adminPageGate(request);
  // Any other API path is not part of this site.
  if (pathname.startsWith("/api/")) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;

  const response = NextResponse.redirect(url, 307);
  // The target depends on these request headers; never cache one visitor's redirect for another.
  response.headers.set("Vary", "Cookie, Accept-Language");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

/* ── Admin portal ─────────────────────────────────────────────────────────── */

/** Production uses the __Host- prefixed name; local HTTP development the plain one. */
const ADMIN_SESSION_COOKIES = ["__Host-km_admin_session", "km_admin_session"] as const;
const ADMIN_LOGIN_PATH = "/admin/login";
const PUBLIC_ADMIN_API_PATHS = new Set(["/api/admin/session"]);

function hasAdminSessionCookie(request: NextRequest): boolean {
  return ADMIN_SESSION_COOKIES.some((name) => Boolean(request.cookies.get(name)?.value));
}

function adminApiGate(request: NextRequest) {
  if (PUBLIC_ADMIN_API_PATHS.has(request.nextUrl.pathname) || hasAdminSessionCookie(request)) {
    return NextResponse.next();
  }
  return NextResponse.json(
    { error: { code: "UNAUTHORIZED", message: "Sign in to continue." } },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

function adminPageGate(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname === ADMIN_LOGIN_PATH) {
    // Already holding a session? Go straight to the portal (the layout re-verifies it).
    if (hasAdminSessionCookie(request) && searchParams.get("reason") !== "expired") {
      return NextResponse.redirect(new URL(safeAdminNext(searchParams.get("next")), request.url));
    }
    return NextResponse.next();
  }

  if (!hasAdminSessionCookie(request)) {
    const login = new URL(ADMIN_LOGIN_PATH, request.url);
    if (pathname !== "/admin") login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

/** Only relative /admin paths are accepted as a post-login target (no open redirect). */
function safeAdminNext(raw: string | null): string {
  return raw && raw.startsWith("/admin") && !raw.startsWith("//") && raw !== ADMIN_LOGIN_PATH ? raw : "/admin";
}

/* ── Language redirect ────────────────────────────────────────────────────── */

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
  // /sitemap.xml, /icons.svg, /favicon.ico, /icons/icon-512.png). /admin and /api/admin are
  // included so the portal gate runs; other /api paths pass straight through.
  matcher: ["/((?!(?:en|hi)(?:/|$)|_next/|.*\\.).*)", "/api/admin/:path*"],
};
