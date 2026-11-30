import type { Metadata } from "next";
import Image from "next/image";

import markImage from "@/assets/brand/kitabmandi-mark.png";
import { Wordmark } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { localizePath } from "@/i18n/config";
import { en } from "@/i18n/dictionaries/en";
import { hi } from "@/i18n/dictionaries/hi";
import { themeInitScript } from "@/lib/theme";
import { fontVariables } from "@/styles/fonts";

import "./globals.css";

// Next.js adds <meta name="robots" content="noindex"> to 404 responses itself.
export const metadata: Metadata = {
  title: `${en.notFound.title} · ${hi.notFound.title} · ${siteConfig.name}`,
};

const button =
  "inline-flex h-13 items-center justify-center gap-2 rounded-full px-7 text-base font-semibold whitespace-nowrap transition-colors";

/**
 * 404 for any URL that matches no page (e.g. /en/old-page). It is served without the /en or /hi
 * layout, so it speaks both languages and links to both home pages.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en-IN" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <main className="relative isolate flex flex-1 items-center overflow-hidden py-20">
          <div
            aria-hidden="true"
            className="bg-dots absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,#000_15%,transparent_70%)]"
          />
          <Container className="text-center">
            {/* Plain links: every page is under another root layout (app/[lang]), so these are full page loads.
                "/" is not a page but a redirect to the visitor's language (src/proxy.ts). */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="inline-flex items-center gap-2.5 rounded-lg" aria-label={en.common.homeLink}>
              <Image src={markImage} alt="" sizes="48px" className="size-12" loading="eager" />
              <Wordmark className="text-[1.6rem]" />
            </a>

            <p className="mt-10 text-sm font-semibold tracking-[0.18em] text-accent-strong uppercase">
              {en.notFound.eyebrow} · <span lang="hi">{hi.notFound.eyebrow}</span>
            </p>
            <h1 className="mx-auto mt-4 max-w-2xl font-display text-[clamp(2.2rem,1.5rem+3vw,3.6rem)] leading-[1.05] font-semibold tracking-[-0.025em] text-balance">
              {en.notFound.heading}
            </h1>
            <p lang="hi" className="mx-auto mt-4 max-w-2xl text-[clamp(1.35rem,1.1rem+1vw,1.9rem)] font-semibold text-muted">
              {hi.notFound.heading}
            </p>

            <p className="mx-auto mt-6 max-w-lg text-lg text-muted">{en.notFound.description}</p>
            <p lang="hi" className="mx-auto mt-2 max-w-lg text-lg text-muted">
              {hi.notFound.description}
            </p>

            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <a
                href={localizePath("en")}
                hrefLang="en"
                className={`${button} bg-primary text-primary-foreground shadow-card hover:bg-primary-hover`}
              >
                {en.notFound.home}
              </a>
              <a
                href={localizePath("hi")}
                hrefLang="hi"
                lang="hi"
                className={`${button} border border-border-strong bg-surface text-foreground hover:border-primary hover:text-primary`}
              >
                {hi.notFound.home}
              </a>
            </div>
          </Container>
        </main>
      </body>
    </html>
  );
}
