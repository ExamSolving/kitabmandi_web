import Image from "next/image";

import appIcon from "@/assets/brand/kitabmandi-app-icon.png";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { PlayStoreBadge } from "@/components/ui/play-store-badge";
import { PlayStoreQr } from "@/components/ui/play-store-qr";
import { siteConfig } from "@/config/site";
import { interpolate } from "@/i18n/config";
import { getDictionary } from "@/i18n/server";

export async function DownloadApp() {
  const { download } = await getDictionary();
  const points = download.points.map((point) => interpolate(point, { version: siteConfig.minAndroidVersion }));

  return (
    <section id="download" aria-labelledby="download-title" className="py-20 md:py-28">
      <Container>
        <div
          className="relative overflow-hidden rounded-[2rem] border border-border bg-surface shadow-elevated"
          data-reveal
        >
          <div aria-hidden="true" className="awning h-[38px] w-full" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -bottom-24 size-[26rem] rounded-full bg-[radial-gradient(circle,rgb(27_94_32/0.1),transparent_65%)] dark:bg-[radial-gradient(circle,rgb(107_192_112/0.12),transparent_65%)]"
          />

          <div className="relative grid gap-12 px-6 pt-10 pb-10 sm:px-12 sm:pt-12 sm:pb-12 lg:grid-cols-[1.25fr_0.75fr] lg:items-center lg:px-16 lg:pb-16">
            <div>
              <div className="flex items-center gap-4">
                <Image
                  src={appIcon}
                  alt={download.appIconAlt}
                  sizes="80px"
                  className="size-18 rounded-[1.35rem] shadow-card ring-1 ring-border sm:size-20"
                />
                <div>
                  <p lang="en" className="font-semibold text-foreground">
                    {siteConfig.appName}
                  </p>
                  <p className="text-sm text-muted">{siteConfig.publisher.name}</p>
                </div>
              </div>

              <h2
                id="download-title"
                className="mt-8 font-display text-[clamp(2rem,1.35rem+2.5vw,3.1rem)] leading-[1.07] font-semibold tracking-[-0.022em] text-balance"
              >
                {download.title}
              </h2>
              <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">{download.description}</p>

              <div className="mt-8">
                <PlayStoreBadge medium="download" size="lg" />
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-muted">
                {points.map((point) => (
                  <li key={point} className="inline-flex items-center gap-2">
                    <Icon name="check_circle" className="size-[18px] text-primary" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <figure className="hidden justify-self-center rounded-3xl border border-border bg-background p-6 text-center shadow-card sm:block lg:justify-self-end">
              <div className="rounded-2xl bg-white p-3.5 ring-1 ring-black/5">
                <PlayStoreQr label={download.qrLabel} className="size-44" />
              </div>
              <figcaption className="mt-4">
                <span className="flex items-center justify-center gap-1.5 text-sm font-semibold text-foreground">
                  <Icon name="qr_code_2" className="size-[18px] text-primary" />
                  {download.qrTitle}
                </span>
                <span className="mt-1 block text-xs text-muted">{download.qrCaption}</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </Container>
    </section>
  );
}
