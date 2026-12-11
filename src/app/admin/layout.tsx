import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { siteConfig } from "@/config/site";
import { THEME_COLORS, themeInitScript } from "@/lib/theme";
import { fontVariables } from "@/styles/fonts";

import "../globals.css";

/**
 * Root layout of the admin portal — separate from the public site's app/[lang] layout, so the
 * marketing pages stay fully static and untouched. Everything under /admin is private:
 * no indexing (also X-Robots-Tag in next.config.ts and Disallow in robots.txt).
 */
export const metadata: Metadata = {
  title: { template: `%s · ${siteConfig.name} Admin`, default: `${siteConfig.name} Admin` },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
