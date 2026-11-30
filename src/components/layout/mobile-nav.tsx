"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { iconButtonNeutral, iconButtonShape } from "@/components/ui/icon-button";
import { cn } from "@/lib/cn";

type MobileNavProps = {
  items: ReadonlyArray<{ label: string; href: string }>;
  labels: { nav: string; open: string; close: string };
  /** Server-rendered icons and footer actions, passed in so no icon data ships in this client bundle. */
  openIcon: ReactNode;
  closeIcon: ReactNode;
  footer: ReactNode;
};

/** Disclosure menu for small screens: Escape, outside click and link clicks close it; focus is managed. */
export function MobileNav({ items, labels, openIcon, closeIcon, footer }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    panelRef.current?.querySelector<HTMLElement>("a[href]")?.focus();

    const close = (returnFocus: boolean) => {
      setOpen(false);
      if (returnFocus) buttonRef.current?.focus();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onBreakpoint = () => {
      if (desktop.matches) close(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      desktop.removeEventListener("change", onBreakpoint);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? labels.close : labels.open}
        onClick={() => setOpen((value) => !value)}
        className={cn("inline-flex", iconButtonShape, iconButtonNeutral)}
      >
        {open ? closeIcon : openIcon}
      </button>

      <div
        id={panelId}
        ref={panelRef}
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-border bg-background shadow-float motion-safe:animate-[pop_0.28s_cubic-bezier(0.2,0.7,0.2,1)_both]"
      >
        <nav aria-label={labels.nav} className="mx-auto max-w-[76rem] px-5 pt-3 pb-6 sm:px-6">
          <ul className="grid gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-4 py-3 text-base font-medium text-foreground transition-colors hover:bg-primary-soft hover:text-primary-soft-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border px-4 pt-5">{footer}</div>
        </nav>
      </div>
    </div>
  );
}
