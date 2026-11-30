import Image from "next/image";
import type { ReactNode } from "react";

import markImage from "@/assets/brand/kitabmandi-mark.png";
import { HomeScreen } from "@/components/mockup/home-screen";
import { PhoneFrame } from "@/components/mockup/phone-frame";
import { ButtonLink } from "@/components/ui/button-link";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { HighlightedText } from "@/components/ui/highlighted-text";
import { PlayStoreBadge } from "@/components/ui/play-store-badge";
import { siteConfig } from "@/config/site";
import { localizePath } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import type { Dictionary } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { formatInr } from "@/lib/format";

export async function Hero() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const { hero } = dict;

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-x-clip">
      <HeroBackdrop />

      <Container className="grid items-center gap-16 pt-10 pb-16 sm:pt-14 lg:grid-cols-[1.08fr_0.92fr] lg:gap-8 lg:pt-16 lg:pb-24">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2.5 rounded-full border border-border bg-surface/80 py-1 pr-4 pl-1 text-sm font-medium text-muted shadow-card backdrop-blur motion-safe:animate-rise">
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
              {hero.badge}
            </span>
            {hero.badgeText}
          </p>

          <h1
            id="hero-title"
            className={cn(
              "mt-6 font-display font-semibold tracking-[-0.03em] text-balance motion-safe:animate-rise motion-safe:[animation-delay:60ms]",
              // Devanagari sets wider and taller than the Fraunces Latin display face.
              locale === "hi"
                ? "text-[clamp(2.2rem,1.45rem+3.2vw,3.7rem)]"
                : "text-[clamp(2.6rem,1.5rem+4.4vw,4.6rem)] leading-[1.02]",
            )}
          >
            <HighlightedText text={hero.title} />
          </h1>

          <p
            lang="hi"
            className="mt-5 text-lg font-medium text-accent-strong motion-safe:animate-rise motion-safe:[animation-delay:110ms]"
          >
            {siteConfig.taglineHindi}
          </p>

          <p className="mt-4 max-w-[35rem] text-lg leading-relaxed text-pretty text-muted motion-safe:animate-rise motion-safe:[animation-delay:150ms]">
            {hero.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 motion-safe:animate-rise motion-safe:[animation-delay:200ms]">
            <PlayStoreBadge medium="hero" size="lg" />
            <ButtonLink href={localizePath(locale, "/#how-it-works")} variant="secondary" size="lg">
              {hero.secondaryCta}
              <Icon name="arrow_forward" className="size-5 transition-transform group-hover:translate-x-0.5" />
            </ButtonLink>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-muted">
            {hero.highlights.map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <Icon name="check_circle" className="size-[18px] text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <HeroVisual hero={hero} />
      </Container>
    </section>
  );
}

function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="bg-dots absolute inset-0 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_0%,#000_35%,transparent_100%)]" />
      <div className="absolute top-[4%] right-[-14rem] size-[44rem] rounded-full bg-[radial-gradient(circle,rgb(27_94_32/0.16),transparent_62%)] dark:bg-[radial-gradient(circle,rgb(107_192_112/0.13),transparent_62%)]" />
      <div className="absolute bottom-[-12rem] left-[-14rem] size-[36rem] rounded-full bg-[radial-gradient(circle,rgb(255_122_0/0.13),transparent_62%)]" />
    </div>
  );
}

function HeroVisual({ hero }: { hero: Dictionary["hero"] }) {
  return (
    <div className="relative mx-auto w-fit motion-safe:animate-pop motion-safe:[animation-delay:120ms]">
      <div className="motion-safe:animate-float">
        <PhoneFrame
          label={hero.phoneLabel}
          className="[--phone-w:clamp(15rem,64vw,19.25rem)]"
        >
          <HomeScreen />
        </PhoneFrame>
      </div>

      <FloatingCard
        className="top-[3%] left-1/2 w-[14.5rem] -translate-x-1/2 sm:top-[45%] sm:-left-40 sm:w-[15.5rem] sm:translate-x-0 lg:-left-44"
        delay="380ms"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fefbf6] ring-1 ring-border">
            <Image src={markImage} alt="" sizes="32px" className="size-8" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-subtle">{hero.notification.meta}</p>
            <p className="text-[13px] leading-snug font-semibold text-foreground">{hero.notification.title}</p>
            <p className="truncate text-xs text-muted">
              {hero.notification.item} · {formatInr(350)}
            </p>
          </div>
        </div>
      </FloatingCard>

      <FloatingCard
        className="-right-32 bottom-[15%] hidden w-[15.5rem] sm:block lg:-right-28"
        delay="560ms"
        floatClassName="motion-safe:animate-float-delayed"
      >
        <div className="space-y-2 text-[12.5px] leading-snug">
          <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-surface-muted px-3 py-2 text-foreground">
            {hero.chat.question}
          </p>
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-primary-foreground">
            {hero.chat.answer}
          </p>
        </div>
        <p className="mt-3 flex items-center gap-1.5 border-t border-border pt-2.5 text-[11.5px] font-medium text-primary-soft-foreground">
          <Icon name="lock" className="size-3.5" />
          {hero.chat.note}
        </p>
      </FloatingCard>

      <FloatingCard className="top-[2%] -right-6 hidden sm:block lg:-right-14" delay="720ms">
        <div className="flex items-center gap-2.5 pr-1">
          <span className="grid size-8 place-items-center rounded-full bg-primary-soft text-primary-soft-foreground">
            <Icon name="near_me" className="size-4" />
          </span>
          <div>
            <p className="text-[13px] leading-tight font-semibold text-foreground">{hero.distance.title}</p>
            <p className="text-[11px] text-subtle">{hero.distance.caption}</p>
          </div>
        </div>
      </FloatingCard>
    </div>
  );
}

function FloatingCard({
  className,
  delay,
  floatClassName = "motion-safe:animate-float",
  children,
}: {
  className?: string;
  delay: string;
  floatClassName?: string;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("absolute z-10 motion-safe:animate-pop", className)}
      style={{ animationDelay: delay }}
    >
      <div
        className={cn(
          "rounded-2xl border border-border bg-surface/95 p-3 shadow-float backdrop-blur-md",
          floatClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
