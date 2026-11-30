import { HighlightedText } from "@/components/ui/highlighted-text";
import { Icon } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { SectionHeading } from "@/components/ui/section-heading";
import { categoryIcons, categoryIds } from "@/config/categories";
import { getDictionary } from "@/i18n/server";
import { cn } from "@/lib/cn";
import { revealDelay } from "@/lib/reveal";

export async function Categories() {
  const { categories } = await getDictionary();

  return (
    <Section id="categories" labelledBy="categories-title">
      <SectionHeading
        id="categories-title"
        eyebrow={categories.eyebrow}
        title={<HighlightedText text={categories.title} />}
        description={categories.description}
      />

      <ul className="mt-14 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        {categoryIds.map((id, index) => (
          <li
            key={id}
            data-reveal
            style={revealDelay(index % 5)}
            className="group rounded-2xl border border-border bg-surface p-4 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-border-strong hover:shadow-float sm:p-5"
          >
            <span
              className={cn(
                "grid size-11 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-105 sm:size-12",
                index % 2 === 0 ? "bg-primary-soft text-primary-soft-foreground" : "bg-accent-soft text-accent-strong",
              )}
            >
              <Icon name={categoryIcons[id]} className="size-6" />
            </span>
            <h3 className="mt-4 text-[0.95rem] leading-snug font-semibold text-foreground sm:text-base">
              {categories.items[id].name}
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted sm:text-sm">{categories.items[id].examples}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
