"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { formatNumber } from "../lib/format";
import { Skeleton } from "./primitives";

export type StatTone = "neutral" | "primary" | "accent" | "success" | "warning" | "error" | "info";

const toneClasses: Record<StatTone, string> = {
  neutral: "bg-surface-muted text-muted",
  primary: "bg-primary-soft text-primary-soft-foreground",
  accent: "bg-accent-soft text-accent-strong",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  error: "bg-error-soft text-error",
  info: "bg-info-soft text-info",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
  isLoading = false,
  href,
  className,
}: {
  label: string;
  value: number | string | null | undefined;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: StatTone;
  isLoading?: boolean;
  href?: string;
  className?: string;
}) {
  const display = typeof value === "number" ? formatNumber(value) : (value ?? "—");
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted">{label}</p>
        {Icon ? (
          <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-xl", toneClasses[tone])}>
            <Icon aria-hidden="true" className="size-[18px]" />
          </span>
        ) : null}
      </div>
      {isLoading ? (
        <Skeleton className="mt-2 h-8 w-24" />
      ) : (
        <p className="mt-1 font-display text-[1.7rem] leading-none font-semibold tracking-[-0.02em] text-foreground tabular-nums">
          {display}
        </p>
      )}
      {hint ? <p className="mt-2 text-[11px] leading-snug text-subtle">{hint}</p> : null}
    </>
  );
  const classes = cn(
    "block rounded-2xl border border-border bg-surface p-4 shadow-card transition-[border-color,box-shadow]",
    href && "hover:border-primary/40 hover:shadow-float",
    className,
  );
  return href ? (
    <Link href={href} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4", className)}>{children}</div>;
}
