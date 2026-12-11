"use client";

import { AlertTriangle, BookOpen, Inbox, Loader2, RefreshCw, type LucideIcon } from "lucide-react";
import Image from "next/image";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";

import { initialsOf } from "../lib/format";
import { Button } from "./button";

/* ── Page header ─────────────────────────────────────────────────────────── */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1.5 text-[11px] font-semibold tracking-[0.16em] text-accent-strong uppercase">{eyebrow}</p>
        ) : null}
        <h1 className="font-display text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-foreground sm:text-[2rem]">
          {title}
        </h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/* ── Loading, empty and error states ─────────────────────────────────────── */

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-lg bg-surface-muted", className)} />;
}

export function InlineSpinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden="true" className={cn("size-4 animate-spin", className)} />;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center",
        className,
      )}
    >
      <div aria-hidden="true" className="bg-dots absolute inset-0 -z-0 opacity-60 [mask-image:radial-gradient(circle,#000_10%,transparent_65%)]" />
      <span className="relative inline-flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p className="relative text-sm font-semibold text-foreground">{title}</p>
      {description ? <p className="relative max-w-md text-xs leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="relative mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-2xl border border-error/30 bg-error-soft px-6 py-10 text-center",
        className,
      )}
    >
      <AlertTriangle aria-hidden="true" className="size-6 text-error" />
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {message ? <p className="max-w-lg text-xs leading-relaxed break-words text-muted">{message}</p> : null}
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-2">
          <RefreshCw aria-hidden="true" /> Try again
        </Button>
      ) : null}
    </div>
  );
}

/* ── People and listing thumbnails ───────────────────────────────────────── */

const avatarTones = [
  "bg-primary-soft text-primary-soft-foreground",
  "bg-accent-soft text-accent-strong",
  "bg-info-soft text-info",
  "bg-success-soft text-success",
  "bg-warning-soft text-warning",
];

function hashIndex(seed: string, size: number): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % size;
}

export function Avatar({
  name,
  src,
  seed,
  size = 36,
  className,
}: {
  name: string | null | undefined;
  src?: string | null;
  seed?: string;
  size?: number;
  className?: string;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={size}
        height={size}
        unoptimized
        className={cn("shrink-0 rounded-full object-cover ring-1 ring-border", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        avatarTones[hashIndex(seed ?? name ?? "?", avatarTones.length)],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}

/** Book-cover style thumbnail; a stamped placeholder when the listing has no photo. */
export function ListingThumb({
  src,
  size = 44,
  className,
}: {
  src: string | null | undefined;
  size?: number;
  className?: string;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={size}
        height={Math.round(size * 1.25)}
        unoptimized
        className={cn("shrink-0 rounded-lg object-cover ring-1 ring-border", className)}
        style={{ width: size, height: Math.round(size * 1.25) }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: Math.round(size * 1.25) }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg bg-surface-muted text-subtle ring-1 ring-border",
        className,
      )}
    >
      <BookOpen className="size-4" />
    </span>
  );
}

/* ── Layout blocks ───────────────────────────────────────────────────────── */

export function KeyValueList({
  items,
  columns = 2,
  className,
}: {
  items: Array<{ label: string; value: ReactNode }>;
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid gap-x-6 gap-y-4",
        columns === 1 ? "grid-cols-1" : columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">{item.label}</dt>
          <dd className="mt-1 text-sm break-words text-foreground">{item.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  padding = true,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <section className={cn("rounded-2xl border border-border bg-surface shadow-card", className)}>
      {title || actions ? (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            {title ? <h2 className="font-display text-base font-semibold tracking-[-0.01em] text-foreground">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={cn(padding && "p-5")}>{children}</div>
    </section>
  );
}

/* ── Form controls ───────────────────────────────────────────────────────── */

const control =
  "h-10 rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-foreground shadow-card transition-[border-color,box-shadow] placeholder:text-subtle hover:border-subtle/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60";

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "pr-8", className)} {...props} />;
}

export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "w-full", className)} {...props} />;
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "h-auto min-h-24 w-full resize-y py-2.5 leading-relaxed", className)} {...props} />;
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50",
        checked ? "bg-primary" : "bg-border-strong",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export function FieldRow({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs leading-relaxed text-muted">{hint}</p> : null}
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
  className,
  label = "Filter",
}: {
  value: T;
  onChange: (value: T) => void;
  items: Array<{ value: T; label: string; count?: number }>;
  className?: string;
  label?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-surface-muted p-1 [scrollbar-width:none]", className)}>
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
              active ? "bg-surface text-foreground shadow-card" : "text-muted hover:text-foreground",
            )}
          >
            {item.label}
            {item.count !== undefined ? (
              <span className="rounded-full bg-surface-muted px-1.5 text-[11px] text-subtle tabular-nums">{item.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** A small copyable id, e.g. a uid or listing id. */
export function IdText({ value, className }: { value: string; className?: string }) {
  return (
    <code
      title={value}
      className={cn("whitespace-nowrap rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-muted select-all", className)}
    >
      {value.length > 22 ? `${value.slice(0, 10)}…${value.slice(-8)}` : value}
    </code>
  );
}
