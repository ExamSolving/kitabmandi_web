import { HighlightedText } from "@/components/ui/highlighted-text";
import { Icon, type IconName } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { getDictionary } from "@/i18n/server";
import type { FeatureId } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { revealDelay } from "@/lib/reveal";

import { FeatureVisual } from "./feature-visuals";

/** Card order and icons. Bento placement: the radius and search cards span two columns, the chat card two rows on desktop. */
const features: ReadonlyArray<{ id: FeatureId; icon: IconName; layout?: string }> = [
  { id: "nearby", icon: "near_me", layout: "md:col-span-2" },
  { id: "chat", icon: "forum", layout: "lg:row-span-2" },
  { id: "listing", icon: "add_a_photo" },
  { id: "alerts", icon: "notifications_active" },
  { id: "wishlist", icon: "favorite" },
  { id: "search", icon: "manage_search", layout: "md:col-span-2" },
];

export async function Features() {
  const dict = await getDictionary();
  const copy = dict.features;

  return (
    <Section id="features" labelledBy="features-title" tone="muted">
      <SectionHeading
        id="features-title"
        eyebrow={copy.eyebrow}
        title={<HighlightedText text={copy.title} />}
        description={copy.description}
      />

      <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, index) => (
          <article
            key={feature.id}
            data-reveal
            style={revealDelay(index % 3)}
            className={cn(
              "flex flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-card",
              feature.layout,
            )}
          >
            <div
              aria-hidden="true"
              className="relative flex min-h-60 flex-1 items-center justify-center overflow-hidden bg-background px-6 py-10"
            >
              <div className="bg-dots absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_80%)]" />
              <div className="relative flex w-full justify-center">
                <FeatureVisual feature={feature.id} dict={dict} />
              </div>
            </div>
            <div className="border-t border-border p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground">
                  <Icon name={feature.icon} className="size-5" />
                </span>
                <h3 className="text-lg leading-snug font-semibold text-foreground">{copy.items[feature.id].title}</h3>
              </div>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">{copy.items[feature.id].description}</p>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}
