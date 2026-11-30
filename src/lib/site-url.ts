/**
 * Canonical origin of the site, used for metadataBase, canonical URLs,
 * the sitemap, robots.txt and JSON-LD.
 *
 * Set NEXT_PUBLIC_SITE_URL (e.g. https://kitabmandi.in) in production.
 * On Vercel the production domain is used automatically when it is not set.
 */
const DEV_FALLBACK = "http://localhost:3000";

function resolveSiteUrl(): URL {
  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const candidate =
    process.env.NEXT_PUBLIC_SITE_URL ?? (vercelDomain ? `https://${vercelDomain}` : undefined) ?? DEV_FALLBACK;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL must be an absolute URL such as https://example.com (received "${candidate}").`);
  }

  if (process.env.NODE_ENV === "production" && candidate === DEV_FALLBACK) {
    console.warn(
      "[site-url] NEXT_PUBLIC_SITE_URL is not set — canonical URLs, the sitemap and social previews will point to localhost.",
    );
  }

  return url;
}

export const siteUrl: URL = resolveSiteUrl();

export function absoluteUrl(path = "/"): string {
  return new URL(path, siteUrl).toString();
}
