"use client";

import { useSyncExternalStore } from "react";

import { interpolate } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { daysBetween, examPhase } from "@/lib/study";

export type DaysLeftLabels = {
  /** "{n} days to go" */
  daysLeft: string;
  tomorrow: string;
  today: string;
  ongoing: string;
  finished: string;
};

/** Today's date on this device, re-read every minute so the count rolls over at midnight. */
function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}

function localToday(): string {
  return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/**
 * The countdown is worked out in the visitor's browser, so the cached page never shows a stale
 * number. Before hydration it reserves its space without text.
 */
export function DaysLeft({
  date,
  endDate,
  labels,
  className,
}: {
  date: string;
  endDate: string | null;
  labels: DaysLeftLabels;
  className?: string;
}) {
  const today = useSyncExternalStore(subscribe, localToday, () => null);

  let label = "";
  let tone: "soon" | "live" | "later" | "over" = "later";
  if (today !== null) {
    const phase = examPhase({ date, endDate }, today);
    const days = daysBetween(today, date);
    if (phase === "today") {
      label = labels.today;
      tone = "live";
    } else if (phase === "ongoing") {
      label = labels.ongoing;
      tone = "live";
    } else if (phase === "over") {
      label = labels.finished;
      tone = "over";
    } else {
      label = days === 1 ? labels.tomorrow : interpolate(labels.daysLeft, { n: days });
      tone = days <= 30 ? "soon" : "later";
    }
  }

  return (
    <span
      className={cn(
        "inline-flex min-h-7 min-w-24 items-center justify-center rounded-full px-3 text-xs font-semibold whitespace-nowrap tabular-nums",
        today === null && "invisible",
        tone === "live" && "bg-accent text-[#2b1400]",
        tone === "soon" && "bg-accent-soft text-accent-strong",
        tone === "later" && "bg-primary-soft text-primary-soft-foreground",
        tone === "over" && "bg-surface-muted text-subtle",
        className,
      )}
    >
      {label || "\u00a0"}
    </span>
  );
}
