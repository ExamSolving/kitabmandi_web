import Image from "next/image";

import markImage from "@/assets/brand/kitabmandi-mark.png";
import { ButtonLink } from "@/components/ui/button-link";
import { Container } from "@/components/ui/container";
import { HighlightedText } from "@/components/ui/highlighted-text";
import { Icon } from "@/components/ui/icon";
import { PlayStoreBadge } from "@/components/ui/play-store-badge";
import { whatsappChatHref } from "@/components/ui/whatsapp";
import { mailtoHref, siteConfig } from "@/config/site";
import { getDictionary } from "@/i18n/server";

export async function FinalCta() {
  const dict = await getDictionary();
  const { finalCta } = dict;
  const whatsapp = whatsappChatHref(dict);

  return (
    <section aria-labelledby="final-cta-title" className="relative isolate overflow-hidden py-24 md:py-32">
      <div
        aria-hidden="true"
        className="bg-dots absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_60%_70%_at_50%_50%,#000_20%,transparent_100%)]"
      />
      <Container className="text-center">
        <div data-reveal>
          <Image src={markImage} alt="" sizes="72px" className="mx-auto size-[72px]" />
          <h2
            id="final-cta-title"
            className="mx-auto mt-6 max-w-3xl font-display text-[clamp(2.3rem,1.4rem+3.6vw,4rem)] leading-[1.04] font-semibold tracking-[-0.028em] text-balance"
          >
            <HighlightedText text={finalCta.title} />
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted">{finalCta.description}</p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <PlayStoreBadge medium="cta" size="lg" />
            {whatsapp ? (
              <ButtonLink href={whatsapp} external newTabHint={dict.common.opensInNewTab} variant="secondary" size="lg">
                <Icon name="whatsapp" className="size-5 text-[#1a9e4b] dark:text-[#25d366]" />
                {finalCta.whatsapp}
              </ButtonLink>
            ) : (
              <ButtonLink href={mailtoHref(siteConfig.support.email, finalCta.emailSubject)} variant="secondary" size="lg">
                {finalCta.contact}
              </ButtonLink>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
