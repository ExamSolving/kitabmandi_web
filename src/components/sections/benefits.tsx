import { HighlightedText } from "@/components/ui/highlighted-text";
import { Icon, type IconName } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { getDictionary } from "@/i18n/server";
import type { BenefitId } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { revealDelay } from "@/lib/reveal";

const benefitIcons: Record<BenefitId, IconName> = {
  save: "savings",
  earn: "currency_rupee",
  reuse: "energy_savings_leaf",
  local: "directions_walk",
};

export async function Benefits() {
  const { benefits } = await getDictionary();

  return (
    <Section id="benefits" labelledBy="benefits-title">
      <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-16">
        <SectionHeading
          id="benefits-title"
          align="left"
          eyebrow={benefits.eyebrow}
          title={<HighlightedText text={benefits.title} />}
          description={benefits.description}
        />

        <ul className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(benefitIcons) as BenefitId[]).map((id, index) => (
            <li
              key={id}
              data-reveal
              style={revealDelay(index, 80)}
              className={cn(
                "rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-7",
                index % 2 === 1 && "sm:translate-y-8",
              )}
            >
              <span
                className={cn(
                  "grid size-12 place-items-center rounded-2xl",
                  index % 3 === 1 ? "bg-accent-soft text-accent-strong" : "bg-primary-soft text-primary-soft-foreground",
                )}
              >
                <Icon name={benefitIcons[id]} className="size-6" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-foreground">{benefits.items[id].title}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">{benefits.items[id].description}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
