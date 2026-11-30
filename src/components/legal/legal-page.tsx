import Link from "next/link";

import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { mailtoHref, siteConfig } from "@/config/site";
import { localizePath, switchLocalePath } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import type { LegalBlock, LegalDocument } from "@/i18n/types";
import { formatIsoDate } from "@/lib/format";
import { renderTemplate } from "@/lib/template";

const linkClass = "font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary";

type InlineLinks = Record<string, React.ReactNode>;

function Block({ block, links }: { block: LegalBlock; links: InlineLinks }) {
  if (block.type === "list") {
    return (
      <ul className="space-y-3">
        {block.items.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden="true" className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-accent" />
            <span>{renderTemplate(item, links)}</span>
          </li>
        ))}
      </ul>
    );
  }
  return <p>{renderTemplate(block.text, links)}</p>;
}

/** Privacy policy and terms of use. `path` is the page's path without the language prefix. */
export async function LegalPage({ document, path }: { document: LegalDocument; path: string }) {
  const locale = await getLocale();
  const dict = await getDictionary();
  const { lastUpdated } = siteConfig.legal;

  // {email}, {privacy} and {googlePrivacy} in the legal text become these links.
  const links: InlineLinks = {
    email: (
      <a href={mailtoHref(siteConfig.support.email)} className={`${linkClass} wrap-anywhere`}>
        {siteConfig.support.email}
      </a>
    ),
    privacy: (
      <Link href={localizePath(locale, "/privacy")} className={linkClass}>
        {dict.legal.privacyLink}
      </Link>
    ),
    googlePrivacy: (
      <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className={linkClass}>
        {dict.legal.googlePrivacyLink}
        <span className="sr-only">{dict.common.opensInNewTab}</span>
      </a>
    ),
  };

  return (
    <article>
      <header className="relative isolate overflow-hidden border-b border-border bg-surface-muted">
        <div
          aria-hidden="true"
          className="bg-dots absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top_right,#000_10%,transparent_70%)]"
        />
        <Container className="py-14 sm:py-20">
          <Link
            href={localizePath(locale)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-primary"
          >
            <Icon name="arrow_back" className="size-4" />
            {dict.common.backToHome}
          </Link>
          <h1 className="mt-6 font-display text-[clamp(2.4rem,1.6rem+3vw,3.6rem)] leading-[1.05] font-semibold tracking-[-0.025em]">
            {document.title}
          </h1>
          <p className="mt-4 text-sm text-subtle">
            {dict.legal.lastUpdated} <time dateTime={lastUpdated}>{formatIsoDate(lastUpdated, locale)}</time>
          </p>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{document.intro}</p>
          {dict.legal.translationNote ? (
            <p className="mt-5 flex max-w-2xl items-start gap-2.5 rounded-2xl border border-border bg-surface px-4 py-3 text-sm leading-relaxed text-muted">
              <Icon name="translate" className="mt-0.5 size-[18px] shrink-0 text-primary" />
              <span>
                {renderTemplate(dict.legal.translationNote, {
                  english: (
                    <a href={switchLocalePath(localizePath(locale, path), "en")} hrefLang="en" className={linkClass}>
                      {dict.legal.englishVersion}
                    </a>
                  ),
                })}
              </span>
            </p>
          ) : null}
        </Container>
      </header>

      <Container className="grid gap-12 py-14 lg:grid-cols-[15rem_1fr] lg:gap-16 lg:py-20">
        <nav aria-label={dict.legal.onThisPage} className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-semibold tracking-[0.16em] text-accent-strong uppercase">{dict.legal.onThisPage}</p>
          <ol className="mt-4 space-y-2.5 border-l border-border text-sm">
            {document.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="-ml-px block border-l border-transparent pl-4 text-muted transition-colors hover:border-primary hover:text-primary"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="max-w-3xl space-y-12">
          {document.sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2
                id={`${section.id}-title`}
                className="font-display text-2xl font-semibold tracking-[-0.01em] text-foreground sm:text-[1.75rem]"
              >
                {section.title}
              </h2>
              <div className="mt-4 space-y-4 leading-relaxed text-muted">
                {section.blocks.map((block, index) => (
                  <Block key={index} block={block} links={links} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </Container>
    </article>
  );
}
