"use client";

import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";

import { LOCALE_COOKIE, localeSettings, locales, switchLocalePath, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

import { iconButtonNeutral, iconButtonShape } from "./icon-button";

/**
 * Language switching. Plain links with a full page load, so <html lang>, fonts and metadata all
 * change with the language. The choice is remembered in a cookie that src/proxy.ts reads when
 * the visitor next opens "/" or another path without a language prefix.
 */

function rememberChoice(event: MouseEvent<HTMLAnchorElement>, locale: Locale) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax${secure}`;
  // Stay on the same section, e.g. /en#faq → /hi#faq.
  if (window.location.hash) event.currentTarget.hash = window.location.hash;
}

type LanguageSwitcherProps = {
  /** The language this button switches to. */
  target: Locale;
  /** Tooltip, written in the target language (e.g. "हिन्दी में देखें"). */
  title: string;
  className?: string;
};

/** Round app-bar button labelled with the other language ("हि" / "EN"). */
export function LanguageSwitcher({ target, title, className }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const { nativeName, shortName } = localeSettings[target];

  return (
    <a
      href={switchLocalePath(pathname, target)}
      hrefLang={target}
      lang={target}
      title={title}
      onClick={(event) => rememberChoice(event, target)}
      className={cn(
        "inline-flex text-[13px] leading-none font-semibold sm:text-sm",
        iconButtonShape,
        iconButtonNeutral,
        className,
      )}
    >
      {/* Screen readers announce the full name ("हिन्दी", "English") in that language. */}
      <span aria-hidden="true">{shortName}</span>
      <span className="sr-only">{nativeName}</span>
    </a>
  );
}

/** Every language by its own name, the current one highlighted (footer). */
export function LanguageLinks({ current, label, className }: { current: Locale; label: string; className?: string }) {
  const pathname = usePathname();

  return (
    <ul aria-label={label} className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {locales.map((locale) => {
        const isCurrent = locale === current;
        return (
          <li key={locale}>
            <a
              href={switchLocalePath(pathname, locale)}
              hrefLang={locale}
              lang={locale}
              aria-current={isCurrent ? "true" : undefined}
              onClick={(event) => rememberChoice(event, locale)}
              className={cn(
                "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                isCurrent
                  ? "border-primary bg-primary-soft text-primary-soft-foreground"
                  : "border-border bg-surface text-muted hover:border-primary hover:text-primary",
              )}
            >
              {localeSettings[locale].nativeName}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
