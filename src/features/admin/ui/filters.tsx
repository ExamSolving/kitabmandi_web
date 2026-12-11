"use client";

import { Search, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import type { AnalyticsRangeKey } from "@/types/admin";

import { toDateInput } from "../lib/format";
import { Select, TextInput } from "./primitives";

export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mb-4 flex flex-wrap items-center gap-2", className)}>{children}</div>;
}

export function FilterSelect<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  label: string;
  className?: string;
}) {
  return (
    <Select aria-label={label} value={value} onChange={(event) => onChange(event.target.value as T)} className={className}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}

/** Debounced search box (350 ms after typing stops, or on Enter). */
export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setDraft(value);
  }

  useEffect(() => {
    if (draft === value) return;
    const timer = window.setTimeout(() => onChange(draft.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [draft, value, onChange]);

  return (
    <div className={cn("relative w-full sm:w-96", className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
      <TextInput
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") onChange(draft.trim());
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="rounded-full pr-9 pl-10"
      />
      {draft ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setDraft("");
            onChange("");
          }}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-subtle hover:text-foreground"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

export interface DateRangeValue {
  range: AnalyticsRangeKey;
  from: string;
  to: string;
}

const PRESETS: Array<{ value: AnalyticsRangeKey; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom" },
];

function defaultCustomRange(): Pick<DateRangeValue, "from" | "to"> {
  const now = new Date();
  return { from: toDateInput(new Date(now.getTime() - 30 * 86_400_000)), to: toDateInput(now) };
}

export function DateRangePicker({ value, onChange }: { value: DateRangeValue; onChange: (value: DateRangeValue) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Date range" className="flex flex-wrap gap-1 rounded-full bg-surface-muted p-1">
        {PRESETS.map((preset) => {
          const active = preset.value === value.range;
          return (
            <button
              key={preset.value}
              type="button"
              aria-pressed={active}
              onClick={() =>
                onChange(
                  preset.value === "custom" && (!value.from || !value.to)
                    ? { range: "custom", ...defaultCustomRange() }
                    : { ...value, range: preset.value },
                )
              }
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                active ? "bg-surface text-foreground shadow-card" : "text-muted hover:text-foreground",
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      {value.range === "custom" ? (
        <div className="flex items-center gap-2">
          <TextInput
            type="date"
            aria-label="From date"
            value={value.from}
            max={value.to || undefined}
            onChange={(event) => onChange({ ...value, from: event.target.value })}
            className="w-auto"
          />
          <span className="text-xs text-subtle">to</span>
          <TextInput
            type="date"
            aria-label="To date"
            value={value.to}
            min={value.from || undefined}
            onChange={(event) => onChange({ ...value, to: event.target.value })}
            className="w-auto"
          />
        </div>
      ) : null}
    </div>
  );
}

/** Serialises a DateRangeValue into API query params. */
export function dateRangeParams(value: DateRangeValue): { range: AnalyticsRangeKey; from?: string; to?: string } {
  if (value.range !== "custom" || !value.from || !value.to) {
    return { range: value.range === "custom" ? "30d" : value.range };
  }
  return {
    range: "custom",
    from: new Date(`${value.from}T00:00:00+05:30`).toISOString(),
    to: new Date(`${value.to}T00:00:00+05:30`).toISOString(),
  };
}
