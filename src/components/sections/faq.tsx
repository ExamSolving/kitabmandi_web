import Link from "next/link";

import { HighlightedText } from "@/components/ui/highlighted-text";
import { Icon } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { whatsappChatHref } from "@/components/ui/whatsapp";
import { mailtoHref, siteConfig } from "@/config/site";
import { localizePath } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import { renderTemplate } from "@/lib/template";

const inlineLink = "font-medium text-primary underline-offset-4 hover:underline";

/** Native <details> accordion: works without JavaScript and keeps every answer in the HTML for search engines. */
export async function Faq() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const { faq } = dict;
  const whatsapp = whatsappChatHref(dict);

  const contact = renderTemplate(whatsapp ? faq.contact : faq.contactEmailOnly, {
    email: (
      <a href={mailtoHref(siteConfig.support.email, faq.emailSubject)} className={`${inlineLink} wrap-anywhere`}>
        {siteConfig.support.email}
      </a>
    ),
    whatsapp: whatsapp ? (
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={inlineLink}>
        {faq.whatsappLink}
        <span className="sr-only">{dict.common.opensInNewTab}</span>
      </a>
    ) : null,
  });

  return (
    <Section id="faq" labelledBy="faq-title" tone="muted">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="faq-title"
            align="left"
            eyebrow={faq.eyebrow}
            title={<HighlightedText text={faq.title} />}
            description={contact}
          />
        </div>

        <div className="divide-y divide-border rounded-3xl border border-border bg-surface px-5 shadow-card sm:px-8" data-reveal>
          {faq.items.map((item) => (
            <details key={item.question} name="faq" className="group py-1">
              <summary className="flex cursor-pointer items-center justify-between gap-6 rounded-lg py-4 text-left font-semibold text-foreground transition-colors hover:text-primary">
                {item.question}
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full border border-border text-muted transition-[transform,background-color,color,border-color] duration-300 group-open:rotate-45 group-open:border-primary group-open:bg-primary group-open:text-primary-foreground"
                >
                  <Icon name="add" className="size-5" />
                </span>
              </summary>
              <div className="pr-2 pb-5 leading-relaxed text-pretty text-muted sm:pr-12">
                <p>{item.answer}</p>
                {item.link ? (
                  <Link
                    href={localizePath(locale, item.link.href)}
                    className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    {item.link.label}
                    <Icon name="chevron_right" className="size-4" />
                  </Link>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
