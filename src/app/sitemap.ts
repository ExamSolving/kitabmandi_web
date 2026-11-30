import type { MetadataRoute } from "next";

import { sitePages } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { languageAlternates, locales, localizePath } from "@/i18n/config";
import { absoluteUrl } from "@/lib/site-url";

/** Every page in every language, each listing its translations (hreflang) for search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = siteConfig.legal.lastUpdated;

  return sitePages.flatMap(({ path, changeFrequency, priority }) => {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([language, href]) => [language, absoluteUrl(href)]),
    );
    return locales.map((locale) => ({
      url: absoluteUrl(localizePath(locale, path)),
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages },
    }));
  });
}
