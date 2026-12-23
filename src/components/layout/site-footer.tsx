import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { LanguageLinks } from "@/components/ui/language-switcher";
import { PlayStoreBadge } from "@/components/ui/play-store-badge";
import { whatsappChatHref } from "@/components/ui/whatsapp";
import { legalNav, mainNav } from "@/config/navigation";
import { mailtoHref, playStoreHref, siteConfig } from "@/config/site";
import { localizePath } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { renderTemplate } from "@/lib/template";

export async function SiteFooter() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const { support, publisher, legal } = siteConfig;
  const whatsapp = whatsappChatHref(dict);

  const exploreLinks = [
    ...mainNav.map((item) => ({ label: dict.nav.main[item.id], href: localizePath(locale, item.href) })),
    { label: dict.exams.navLabel, href: localizePath(locale, "/exams") },
    { label: dict.bookSets.navLabel, href: localizePath(locale, "/book-sets") },
  ];
  const legalLinks = legalNav.map((item) => ({ label: dict.nav.legal[item.id], href: localizePath(locale, item.href) }));

  return (
    <footer className="border-t border-border bg-surface-muted">
      <Container className="py-16 lg:py-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-[1.35fr_0.8fr_0.8fr_1.25fr]">
          <div className="col-span-2 lg:col-span-1">
            <Logo href={localizePath(locale)} label={dict.common.homeLink} />
            <p lang="hi" className="mt-5 text-base font-medium text-accent-strong">
              {siteConfig.taglineHindi}
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{dict.footer.about}</p>
            <PlayStoreBadge medium="footer" className="mt-6" />
          </div>

          <FooterColumn title={dict.footer.explore} links={exploreLinks} />
          <FooterColumn title={dict.footer.legal} links={legalLinks} />

          <div className="col-span-2 sm:col-span-1">
            <h2 className="text-sm font-semibold text-foreground">{dict.footer.contact}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href={mailtoHref(support.email, dict.footer.emailSubject)}
                  className="inline-flex items-center gap-2 wrap-anywhere text-muted transition-colors hover:text-primary"
                >
                  <Icon name="mail" className="size-4 shrink-0" />
                  {support.email}
                </a>
              </li>
              {whatsapp ? (
                <li>
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-muted transition-colors hover:text-primary"
                  >
                    <Icon name="whatsapp" className="size-4 shrink-0" />
                    {dict.whatsapp.support}
                    <span className="sr-only">{dict.common.opensInNewTab}</span>
                  </a>
                </li>
              ) : null}
              <li>
                <a
                  href={playStoreHref("footer")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-muted transition-colors hover:text-primary"
                >
                  <Icon name="north_east" className="size-4 shrink-0" />
                  {dict.footer.playLink}
                  <span className="sr-only">{dict.common.opensInNewTab}</span>
                </a>
              </li>
            </ul>

            <h2 className="mt-8 text-sm font-semibold text-foreground">{dict.language.label}</h2>
            <LanguageLinks current={locale} label={dict.language.label} className="mt-3" />
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-border pt-8 text-xs leading-relaxed text-subtle md:flex-row md:items-center md:justify-between">
          <p>
            {renderTemplate(dict.footer.copyright, {
              year: legal.copyrightYear,
              publisher: (
                <a
                  href={publisher.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-muted underline-offset-4 hover:text-primary hover:underline"
                >
                  {publisher.name}
                  <span className="sr-only">{dict.common.opensInNewTab}</span>
                </a>
              ),
            })}
          </p>
          <p>{dict.footer.trademarks}</p>
        </div>
      </Container>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: ReadonlyArray<{ label: string; href: string }> }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <ul className="mt-4 space-y-3 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-muted transition-colors hover:text-primary">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
