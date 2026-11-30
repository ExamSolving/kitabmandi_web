import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Container } from "./container";

type Tone = "default" | "muted" | "deep";

const toneClasses: Record<Tone, string> = {
  default: "bg-background text-foreground",
  muted: "bg-surface-muted text-foreground",
  deep: "bg-deep text-deep-foreground",
};

type SectionProps = {
  id: string;
  /** id of the section's heading, announced as the region name by screen readers. */
  labelledBy: string;
  tone?: Tone;
  className?: string;
  containerClassName?: string;
  children: ReactNode;
};

export function Section({ id, labelledBy, tone = "default", className, containerClassName, children }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn("relative py-20 md:py-28", toneClasses[tone], className)}
    >
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
