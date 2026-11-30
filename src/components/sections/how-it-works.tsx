import { ButtonLink } from "@/components/ui/button-link";
import { HighlightedText } from "@/components/ui/highlighted-text";
import { Icon, type IconName } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { playStoreHref, siteConfig } from "@/config/site";
import { interpolate } from "@/i18n/config";
import { getDictionary } from "@/i18n/server";
import type { JourneyId } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { revealDelay } from "@/lib/reveal";

/** Journey order and icons; the four steps of each journey are in the dictionary, in the same order. */
const journeys: ReadonlyArray<{ id: JourneyId; icon: IconName; stepIcons: readonly [IconName, IconName, IconName, IconName] }> = [
  { id: "buyers", icon: "shopping_bag", stepIcons: ["location_on", "search", "forum", "handshake"] },
  { id: "sellers", icon: "storefront", stepIcons: ["photo_camera", "edit_note", "campaign", "task_alt"] },
];

export async function HowItWorks() {
  const dict = await getDictionary();
  const copy = dict.howItWorks;

  return (
    <Section id="how-it-works" labelledBy="how-it-works-title">
      <SectionHeading
        id="how-it-works-title"
        eyebrow={copy.eyebrow}
        title={<HighlightedText text={copy.title} />}
        description={copy.description}
      />

      <div className="mt-14 grid gap-6 lg:grid-cols-2">
        {journeys.map((journey, index) => {
          const isBuyer = journey.id === "buyers";
          const { title, summary, steps } = copy.journeys[journey.id];
          return (
            <article
              key={journey.id}
              data-reveal
              style={revealDelay(index, 120)}
              aria-labelledby={`journey-${journey.id}`}
              className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-9"
            >
              <span
                aria-hidden="true"
                className={cn("absolute inset-x-0 top-0 h-1", isBuyer ? "bg-primary" : "bg-accent")}
              />
              <header className="flex items-center gap-4">
                <span
                  className={cn(
                    "grid size-12 shrink-0 place-items-center rounded-2xl",
                    isBuyer ? "bg-primary-soft text-primary-soft-foreground" : "bg-accent-soft text-accent-strong",
                  )}
                >
                  <Icon name={journey.icon} className="size-6" />
                </span>
                <div>
                  <h3 id={`journey-${journey.id}`} className="font-display text-2xl font-semibold tracking-[-0.01em]">
                    {title}
                  </h3>
                  <p className="text-sm text-muted">{summary}</p>
                </div>
              </header>

              <ol className="mt-8">
                {steps.map((step, stepIndex) => (
                  <li key={step.title} className="relative flex gap-4 pb-7 last:pb-0">
                    {stepIndex < steps.length - 1 ? (
                      <span aria-hidden="true" className="absolute top-11 bottom-1 left-5 w-px bg-border" />
                    ) : null}
                    <span
                      className={cn(
                        "relative grid size-10 shrink-0 place-items-center rounded-full border font-display text-base font-semibold",
                        isBuyer
                          ? "border-primary/30 bg-primary-soft text-primary-soft-foreground"
                          : "border-accent/30 bg-accent-soft text-accent-strong",
                      )}
                    >
                      {stepIndex + 1}
                    </span>
                    <div className="pt-1.5">
                      <h4 className="flex items-center gap-2 font-semibold text-foreground">
                        {step.title}
                        <Icon name={journey.stepIcons[stepIndex] ?? "check_circle"} className="size-4 text-subtle" />
                      </h4>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </article>
          );
        })}
      </div>

      <div className="mt-12 flex flex-col items-center gap-3 text-center" data-reveal>
        <ButtonLink href={playStoreHref("steps")} external newTabHint={dict.common.opensInNewTab} size="lg">
          <Icon name="download" className="size-5" />
          <span className="xs:hidden">{copy.ctaShort}</span>
          <span className="hidden xs:inline">{copy.ctaLong}</span>
        </ButtonLink>
        <p className="text-sm text-subtle">{interpolate(copy.requirements, { version: siteConfig.minAndroidVersion })}</p>
      </div>
    </Section>
  );
}
