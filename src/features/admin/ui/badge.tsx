import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "primary" | "accent" | "success" | "warning" | "error" | "info";

const tones: Record<BadgeTone, { soft: string; dot: string }> = {
  neutral: { soft: "bg-surface-muted text-muted ring-border", dot: "bg-subtle" },
  primary: { soft: "bg-primary-soft text-primary-soft-foreground ring-primary/20", dot: "bg-primary" },
  accent: { soft: "bg-accent-soft text-accent-strong ring-accent/25", dot: "bg-accent" },
  success: { soft: "bg-success-soft text-success ring-success/20", dot: "bg-success" },
  warning: { soft: "bg-warning-soft text-warning ring-warning/25", dot: "bg-warning" },
  error: { soft: "bg-error-soft text-error ring-error/20", dot: "bg-error" },
  info: { soft: "bg-info-soft text-info ring-info/20", dot: "bg-info" },
};

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] leading-5 font-semibold whitespace-nowrap ring-1 ring-inset",
        tones[tone].soft,
        className,
      )}
    >
      {dot ? <span aria-hidden="true" className={cn("size-1.5 rounded-full", tones[tone].dot)} /> : null}
      {children}
    </span>
  );
}
