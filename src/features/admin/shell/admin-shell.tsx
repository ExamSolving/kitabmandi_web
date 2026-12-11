"use client";

import { ExternalLink, LogOut, Menu, Moon, ShieldCheck, Sun, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import markImage from "@/assets/brand/kitabmandi-mark.png";
import { Wordmark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { adminNavigation, adminRoutes, type AdminNavItem } from "@/config/admin-navigation";
import { cn } from "@/lib/cn";
import { ROLE_LABELS, hasPermission } from "@/server/admin/auth/roles";
import type { AdminSessionInfo } from "@/types/admin";

import { adminFetch } from "../lib/admin-fetch";
import { initialsOf } from "../lib/format";
import { InlineSpinner } from "../ui/primitives";
import { ToastProvider, useToast } from "../ui/toast";
import { AdminSessionProvider, useAdminSession } from "./admin-session-context";

/**
 * Admin application shell: sidebar + top bar in the KitabMandi look (paper and green, the stall's
 * awning stripe on top). Rendered only after the server layout verified the session.
 */
export function AdminShell({ session, children }: { session: AdminSessionInfo; children: ReactNode }) {
  return (
    <AdminSessionProvider session={session}>
      <ToastProvider>
        <ShellLayout>{children}</ShellLayout>
      </ToastProvider>
    </AdminSessionProvider>
  );
}

function isActive(item: AdminNavItem, pathname: string): boolean {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function ShellLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div data-admin-shell className="flex min-h-dvh bg-background">
      <aside className="sticky top-0 hidden h-dvh w-[17rem] shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <SidebarContent />
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-[#0b1a12]/45 backdrop-blur-[2px]"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[18rem] max-w-[86vw] flex-col border-r border-border bg-surface shadow-elevated motion-safe:animate-drawer-in">
            <SidebarContent onClose={() => setOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setOpen(true)} />
        <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-6 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const session = useAdminSession();
  return (
    <>
      <div aria-hidden="true" className="awning h-3.5 shrink-0 [--awning-stripe:18px]" />
      <div className="flex h-16 items-center justify-between gap-2 px-5">
        <Link href={adminRoutes.dashboard} className="flex items-center gap-2.5 rounded-lg" aria-label="KitabMandi admin home">
          <Image src={markImage} alt="" sizes="32px" className="size-8" priority />
          <Wordmark className="text-[1.2rem]" />
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-accent-strong uppercase">
            Admin
          </span>
        </Link>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-full p-1.5 text-subtle hover:bg-surface-muted hover:text-foreground"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        ) : null}
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 pt-2 pb-4">
        {adminNavigation.map((group) => {
          const items = group.items.filter((item) => hasPermission(session.role, item.permission));
          if (items.length === 0) return null;
          return (
            <div key={group.heading} className="mb-5">
              <p className="mb-1.5 px-3 text-[10px] font-semibold tracking-[0.14em] text-subtle uppercase">{group.heading}</p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = isActive(item, pathname);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-primary-soft text-primary-soft-foreground"
                            : "text-muted hover:bg-surface-muted hover:text-foreground",
                        )}
                      >
                        {active ? (
                          <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-accent" />
                        ) : null}
                        <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-border p-3">
        <UserCard />
      </div>
    </>
  );
}

function UserCard() {
  const session = useAdminSession();
  return (
    <div className="flex items-center gap-3 rounded-xl bg-surface-muted/70 px-2.5 py-2">
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
        {initialsOf(session.displayName ?? session.email)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{session.displayName ?? session.email ?? session.uid}</p>
        <p className="flex items-center gap-1 truncate text-[11px] text-subtle">
          <ShieldCheck aria-hidden="true" className="size-3 text-primary" />
          {ROLE_LABELS[session.role]}
        </p>
      </div>
      <LogoutButton />
    </div>
  );
}

function LogoutButton() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = useState(false);
  const logout = async () => {
    setPending(true);
    try {
      await adminFetch("/api/admin/session", { method: "DELETE", noRedirect: true });
    } catch {
      toast({ title: "Could not sign out cleanly", tone: "warning" });
    } finally {
      router.replace(adminRoutes.login);
      router.refresh();
    }
  };
  return (
    <button
      type="button"
      onClick={logout}
      disabled={pending}
      aria-label="Sign out"
      title="Sign out"
      className="rounded-full p-2 text-subtle hover:bg-surface hover:text-error disabled:opacity-50"
    >
      {pending ? <InlineSpinner /> : <LogOut aria-hidden="true" className="size-4" />}
    </button>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const current = adminNavigation.flatMap((group) => group.items).find((item) => isActive(item, pathname));
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-xl sm:px-6 lg:px-10">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open menu"
        className="rounded-full p-2 text-muted hover:bg-surface-muted hover:text-foreground lg:hidden"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{current?.label ?? "Admin"}</p>
        <p className="hidden truncate text-[11px] text-subtle sm:block">KitabMandi admin portal · restricted area</p>
      </div>
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-muted transition-colors hover:border-primary hover:text-primary sm:inline-flex"
      >
        <ExternalLink aria-hidden="true" className="size-3.5" />
        View website
      </a>
      <ThemeToggle
        labels={{ toggle: "Switch theme", toLight: "Switch to light theme", toDark: "Switch to dark theme" }}
        lightIcon={<Sun aria-hidden="true" className="size-[18px]" />}
        darkIcon={<Moon aria-hidden="true" className="size-[18px]" />}
      />
    </header>
  );
}
