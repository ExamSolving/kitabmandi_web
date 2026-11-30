import { HighlightedText } from "@/components/ui/highlighted-text";
import { Icon, type IconName } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { getDictionary } from "@/i18n/server";
import type { SafetyId } from "@/i18n/types";
import { revealDelay } from "@/lib/reveal";

const safetyIcons: Record<SafetyId, IconName> = {
  privateNumber: "phone_disabled",
  sellerPhotos: "photo_library",
  weeklyLimit: "event_repeat",
  noPayments: "payments",
  cleanup: "auto_delete",
  deleteAccount: "delete_forever",
};

export async function Safety() {
  const { safety } = await getDictionary();

  return (
    <Section id="safety" labelledBy="safety-title" tone="deep" className="isolate overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1.1px,transparent_1.2px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top_left,#000_20%,transparent_70%)]" />
        <div className="absolute -top-40 -right-40 size-[34rem] rounded-full bg-[radial-gradient(circle,rgb(255_160_64/0.16),transparent_65%)]" />
        <div className="absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-[radial-gradient(circle,rgb(102_187_106/0.18),transparent_65%)]" />
      </div>

      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="safety-title"
            tone="deep"
            align="left"
            eyebrow={safety.eyebrow}
            title={<HighlightedText text={safety.title} />}
            description={safety.description}
          />

          <div className="mt-10 rounded-2xl border border-white/12 bg-white/[0.05] p-6" data-reveal>
            <p className="flex items-center gap-2.5 font-semibold text-deep-foreground">
              <span className="grid size-8 place-items-center rounded-lg bg-[#ffb35e]/15 text-[#ffb35e]">
                <Icon name="lightbulb" className="size-[18px]" />
              </span>
              {safety.tipsTitle}
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-deep-muted">
              {safety.tips.map((tip) => (
                <li key={tip} className="flex gap-2.5">
                  <Icon name="check_circle" className="mt-0.5 size-4 shrink-0 text-[#8fd493]" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(safetyIcons) as SafetyId[]).map((id, index) => (
            <li
              key={id}
              data-reveal
              style={revealDelay(index % 2, 90)}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors duration-300 hover:border-white/20 hover:bg-white/[0.07]"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-[#ffb35e]/15 text-[#ffb35e]">
                <Icon name={safetyIcons[id]} className="size-[22px]" />
              </span>
              <h3 className="mt-4 font-semibold text-deep-foreground">{safety.items[id].title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-deep-muted">{safety.items[id].description}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
