import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type SectionHeadingProps = {
  id: string;
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
  /** Use "deep" on dark brand bands. */
  tone?: "default" | "deep";
  className?: string;
};

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = "center",
  tone = "default",
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)} data-reveal>
      <p
        className={cn(
          "inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em]",
          tone === "deep" ? "text-[#ffb35e]" : "text-accent-strong",
        )}
      >
        <span aria-hidden="true" className="h-px w-6 bg-current opacity-70" />
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[clamp(2rem,1.35rem+2.5vw,3.1rem)] font-semibold leading-[1.07] tracking-[-0.022em] text-balance"
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-5 text-base leading-relaxed text-pretty sm:text-lg",
            tone === "deep" ? "text-deep-muted" : "text-muted",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
