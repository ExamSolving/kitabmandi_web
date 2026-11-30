import type { Metadata } from "next";

import { siteConfig } from "@/config/site";
import { languageAlternates, localeSettings, locales, localizePath, type Locale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";

/** Open Graph fields shared by every page in a language. Next.js merges metadata shallowly, so pages spread these in. */
export function baseOpenGraph(locale: Locale) {
  return {
    type: "website",
    siteName: siteConfig.name,
    locale: localeSettings[locale].ogLocale,
    alternateLocale: locales.filter((other) => other !== locale).map((other) => localeSettings[other].ogLocale),
  } as const;
}

type PageMetadataInput = {
  /** Page title; omit for the home page to use the default site title. */
  title?: string;
  description?: string;
  /** Path without the language prefix, e.g. "/privacy". */
  path: string;
};

/** Canonical URL, hreflang alternates and matching Open Graph and X/Twitter tags for a page in the current language. */
export async function pageMetadata({ title, description, path }: PageMetadataInput): Promise<Metadata> {
  const locale = await getLocale();
  const { meta } = await getDictionary();
  const url = localizePath(locale, path);
  const shareTitle = title ? `${title} · ${siteConfig.name}` : meta.title;
  const shareDescription = description ?? meta.description;

  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: { ...baseOpenGraph(locale), url, title: shareTitle, description: shareDescription },
    twitter: { card: "summary_large_image", title: shareTitle, description: shareDescription },
  };
}
