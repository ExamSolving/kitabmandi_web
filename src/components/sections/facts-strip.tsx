import { Container } from "@/components/ui/container";
import { getDictionary } from "@/i18n/server";
import { cn } from "@/lib/cn";

/** Product facts (not user metrics) in a single strip under the hero. */
export async function FactsStrip() {
  const { facts } = await getDictionary();

  return (
    <section aria-label={facts.label} className="relative pb-6">
      <Container>
        <dl className="grid grid-cols-2 overflow-hidden rounded-3xl border border-border bg-surface shadow-card lg:grid-cols-4">
          {facts.items.map((fact, index) => (
            <div
              key={fact.label}
              className={cn(
                "flex flex-col gap-1.5 border-border px-5 py-6 sm:px-8 sm:py-8",
                index % 2 === 0 && "border-r",
                index === 1 && "lg:border-r",
                index < 2 && "border-b lg:border-b-0",
              )}
            >
              <dt className="order-2 text-sm leading-snug text-muted">{fact.label}</dt>
              <dd className="order-1 font-display text-[clamp(1.9rem,1.4rem+1.6vw,2.6rem)] leading-none font-semibold tracking-[-0.02em] text-foreground">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
