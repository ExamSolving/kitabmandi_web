import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { PlayStoreBadge } from "@/components/ui/play-store-badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { WhatsAppChatButton, WhatsAppIconButton } from "@/components/ui/whatsapp";
import { mainNav } from "@/config/navigation";
import { playStoreHref } from "@/config/site";
import { localizePath, otherLocale } from "@/i18n/config";
import { dictionaryFor, getDictionary, getLocale } from "@/i18n/server";

import { MobileNav } from "./mobile-nav";

export async function SiteHeader() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const switchTo = otherLocale(locale);
  const navItems = mainNav.map((item) => ({ label: dict.nav.main[item.id], href: localizePath(locale, item.href) }));

  return (
    <header className="site-header sticky top-0 z-50 border-b border-transparent bg-background/80 backdrop-blur-xl">
      <Container className="flex h-[var(--header-h)] items-center justify-between gap-3">
        <Logo href={localizePath(locale)} label={dict.common.homeLink} condensed />

        <nav aria-label={dict.nav.mainLabel} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-full px-3 py-2 text-sm font-medium whitespace-nowrap text-muted transition-colors hover:bg-primary-soft hover:text-primary-soft-foreground xl:px-3.5"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* On phones the floating button and the menu carry WhatsApp, keeping the bar uncluttered. */}
          <WhatsAppIconButton className="hidden sm:inline-flex" />
          <ThemeToggle
            labels={dict.theme}
            lightIcon={<Icon name="light_mode" className="size-[18px] sm:size-5" />}
            darkIcon={<Icon name="dark_mode" className="size-[18px] sm:size-5" />}
          />
          <LanguageSwitcher target={switchTo} title={dictionaryFor(switchTo).language.switchTitle} />
          {/* Phones under 410px get a round icon button, so the theme and language toggles still fit. */}
          <a
            href={playStoreHref("header")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex size-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary text-[13px] font-semibold whitespace-nowrap text-primary-foreground shadow-card transition-colors hover:bg-primary-hover min-[410px]:w-auto min-[410px]:px-3.5 sm:h-11 sm:pr-5 sm:pl-4 sm:text-sm"
          >
            <Icon name="download" className="size-[18px] min-[410px]:max-sm:hidden" />
            <span className="sr-only min-[410px]:not-sr-only sm:hidden">{dict.header.getApp}</span>
            <span className="hidden sm:inline">{dict.header.downloadApp}</span>
            <span className="sr-only">{dict.header.downloadHint}</span>
          </a>
          <MobileNav
            items={navItems}
            labels={{ nav: dict.nav.mobileLabel, open: dict.nav.openMenu, close: dict.nav.closeMenu }}
            openIcon={<Icon name="menu" className="size-[22px]" />}
            closeIcon={<Icon name="close" className="size-[22px]" />}
            footer={
              <>
                <PlayStoreBadge medium="mobile-menu" />
                <WhatsAppChatButton />
              </>
            }
          />
        </div>
      </Container>
    </header>
  );
}
