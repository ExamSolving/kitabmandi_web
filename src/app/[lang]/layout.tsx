import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { JsonLd } from "@/components/ui/json-ld";
import { WhatsAppFab } from "@/components/ui/whatsapp";
import { siteConfig } from "@/config/site";
import { localeSettings, locales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { baseOpenGraph } from "@/lib/metadata";
import { siteUrl } from "@/lib/site-url";
import { siteStructuredData } from "@/lib/structured-data";
import { THEME_COLORS, themeInitScript } from "@/lib/theme";
import { devanagariFontFiles, fontVariables } from "@/styles/fonts";

import "../globals.css";

/** Every page is prerendered once per language: /en/... and /hi/... */
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const { meta } = await getDictionary();

  return {
    metadataBase: siteUrl,
    title: {
      default: meta.title,
      template: `%s · ${siteConfig.name}`,
    },
    description: meta.description,
    applicationName: siteConfig.name,
    keywords: [...meta.keywords],
    authors: [{ name: siteConfig.publisher.name, url: siteConfig.publisher.url }],
    creator: siteConfig.publisher.name,
    publisher: siteConfig.publisher.name,
    category: "shopping",
    openGraph: {
      ...baseOpenGraph(locale),
      title: meta.title,
      description: meta.description,
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
    formatDetection: { telephone: false, address: false, email: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  // Initial browser-toolbar colour; <ThemeToggle> keeps it in step with the chosen theme.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const dict = await getDictionary();

  // Hindi text is set in Poppins Devanagari: fetch it with the page so it is ready before first paint.
  if (locale === "hi") {
    for (const href of devanagariFontFiles) {
      preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
    }
  }

  return (
    // The inline script sets data-theme before first paint (the visitor's choice, else the OS setting).
    // React never renders that attribute, so it is left alone; suppressHydrationWarning covers the difference.
    <html
      lang={localeSettings[locale].htmlLang}
      data-scroll-behavior="smooth"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-float"
        >
          {dict.common.skipToContent}
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
        <WhatsAppFab />
        <JsonLd data={siteStructuredData(locale, dict)} />
      </body>
    </html>
  );
}
