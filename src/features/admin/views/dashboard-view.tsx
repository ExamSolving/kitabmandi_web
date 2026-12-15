"use client";

import {
  BadgeCheck,
  BellRing,
  BookOpen,
  ChevronRight,
  Flag,
  LifeBuoy,
  MessagesSquare,
  RefreshCw,
  ShieldOff,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import type { DashboardStats } from "@/types/admin";

import { useAdminQuery } from "../hooks/use-admin-query";
import { formatInr, formatRelative, formatTime } from "../lib/format";
import { adminLinks } from "../lib/links";
import { useAdminSession, useCan } from "../shell/admin-session-context";
import { Button } from "../ui/button";
import { CategoryBars, ChartCard } from "../ui/charts";
import { Avatar, ErrorState, InlineSpinner, ListingThumb, PageHeader, Panel, Skeleton } from "../ui/primitives";
import { StatCard, StatGrid } from "../ui/stat-card";
import { StatusBadge, listingStatusMeta, ticketStatusMeta } from "../ui/status";

function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function ListPanel({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  return (
    <Panel
      title={title}
      padding={false}
      actions={
        <Link href={href} className="text-xs font-semibold text-primary hover:underline">
          View all →
        </Link>
      }
    >
      <ul className="divide-y divide-border">{children}</ul>
    </Panel>
  );
}

export function DashboardView() {
  const session = useAdminSession();
  const canReports = useCan("reports:read");
  const { data: s, error, isLoading, isRefreshing, refetch } = useAdminQuery<DashboardStats>("/api/admin/stats");
  const loading = isLoading && !s;
  const firstName = (session.displayName ?? "").split(" ")[0];

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        description={
          s ? `Here is KitabMandi right now · updated ${formatTime(s.generatedAt)} (refreshes at most once a minute).` : "Here is KitabMandi right now."
        }
        actions={
          <Button variant="secondary" size="sm" onClick={refetch} disabled={isRefreshing}>
            {isRefreshing ? <InlineSpinner /> : <RefreshCw aria-hidden="true" />}
            Refresh
          </Button>
        }
      />

      {error && !s ? <ErrorState message={error.message} onRetry={refetch} /> : null}

      {!error || s ? (
        <div className="space-y-6">
          {s && s.reports.open > 0 && canReports ? (
            <Link
              href={adminRoutes.reports}
              className="flex items-center gap-3 rounded-2xl border border-error/25 bg-error-soft px-4 py-3 transition-colors hover:border-error/45"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface text-error">
                <Flag aria-hidden="true" className="size-4.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {s.reports.open === 1 ? "1 report needs review" : `${s.reports.open} reports need review`}
                </span>
                <span className="block text-xs text-muted">Students reported listings or people in the app.</span>
              </span>
              <span className="hidden items-center gap-0.5 text-sm font-medium text-error sm:inline-flex">
                Review <ChevronRight aria-hidden="true" className="size-4" />
              </span>
            </Link>
          ) : null}
          <StatGrid>
            <StatCard
              label="Registered students"
              value={s?.users.total}
              hint={s ? `${s.users.newThisMonth} joined in the last 30 days` : undefined}
              icon={Users}
              tone="primary"
              isLoading={loading}
              href={adminRoutes.users}
            />
            <StatCard
              label="Live listings"
              value={s?.listings.active}
              hint={s ? `${s.listings.newThisWeek} posted in the last 7 days` : undefined}
              icon={BookOpen}
              tone="accent"
              isLoading={loading}
              href={adminRoutes.listings}
            />
            <StatCard
              label="Active chats this week"
              value={s?.chats.activeThisWeek}
              hint={s ? `${s.chats.total} conversations in total` : undefined}
              icon={MessagesSquare}
              tone="info"
              isLoading={loading}
              href={adminRoutes.chats}
            />
            <StatCard
              label="Open support tickets"
              value={s ? s.tickets.open + s.tickets.inProgress : undefined}
              hint={s ? `${s.tickets.open} new · ${s.tickets.inProgress} in progress` : undefined}
              icon={LifeBuoy}
              tone={s && s.tickets.open > 0 ? "warning" : "success"}
              isLoading={loading}
              href={adminRoutes.tickets}
            />
            <StatCard label="New students today" value={s?.users.newToday} hint="Since midnight IST" icon={UserPlus} isLoading={loading} />
            <StatCard
              label="Books sold"
              value={s?.listings.sold}
              hint="Marked sold by sellers (cleaned up 7 days later)"
              icon={BadgeCheck}
              tone="success"
              isLoading={loading}
            />
            <StatCard
              label="Reachable by push"
              value={s?.users.pushEnabled}
              hint={s && s.users.total > 0 ? `${Math.round((s.users.pushEnabled / s.users.total) * 100)}% of students` : undefined}
              icon={BellRing}
              isLoading={loading}
              href={adminRoutes.notifications}
            />
            <StatCard
              label="Featured listings"
              value={s?.listings.featured}
              hint="Shown first in every student's feed"
              icon={Sparkles}
              tone="accent"
              isLoading={loading}
            />
          </StatGrid>

          <div className="grid gap-6 xl:grid-cols-3">
            {s ? (
              <ChartCard
                className="xl:col-span-2"
                height={372}
                title="Growth · last 30 days"
                description="New sign-ups and new listings per day (IST)"
                granularity="day"
                series={[
                  { key: "signups", label: "Sign-ups", points: s.series.signups },
                  { key: "listings", label: "New listings", points: s.series.listings },
                ]}
              />
            ) : (
              <Skeleton className="h-[490px] xl:col-span-2" />
            )}
            <Panel title="Live listings by category" description="Where the books are right now">
              {s ? (
                <CategoryBars
                  items={[...s.categories]
                    .sort((a, b) => b.active - a.active)
                    .map((c) => ({ label: c.name, value: c.active }))}
                />
              ) : (
                <div className="space-y-3">
                  {Array.from({ length: 8 }, (_, i) => (
                    <Skeleton key={i} className="h-6" />
                  ))}
                </div>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
            <ListPanel title="Latest listings" href={adminRoutes.listings}>
              {(s?.recent.listings ?? []).map((listing) => (
                <li key={listing.id}>
                  <Link href={adminLinks.listing(listing.id)} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted/60">
                    <ListingThumb src={listing.images[0]} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{listing.title}</p>
                      <p className="truncate text-xs text-subtle">
                        {formatInr(listing.price)} · {listing.location.city || "No city"} · {formatRelative(listing.createdAt)}
                      </p>
                    </div>
                    <StatusBadge meta={listingStatusMeta[listing.status]} />
                  </Link>
                </li>
              ))}
              {loading ? <LoadingRows /> : null}
            </ListPanel>
            <ListPanel title="Newest students" href={adminRoutes.users}>
              {(s?.recent.users ?? []).map((user) => (
                <li key={user.uid}>
                  <Link href={adminLinks.user(user.uid)} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted/60">
                    <Avatar name={user.name} src={user.photoUrl} seed={user.uid} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                      <p className="truncate text-xs text-subtle">{user.email ?? user.phone ?? user.uid}</p>
                    </div>
                    <span className="text-xs text-subtle">{formatRelative(user.createdAt)}</span>
                  </Link>
                </li>
              ))}
              {loading ? <LoadingRows /> : null}
            </ListPanel>
            <ListPanel title="Latest support tickets" href={adminRoutes.tickets}>
              {(s?.recent.tickets ?? []).map((ticket) => (
                <li key={ticket.id}>
                  <Link href={`${adminRoutes.tickets}?open=${encodeURIComponent(ticket.id)}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted/60">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{ticket.title}</p>
                      <p className="truncate text-xs text-subtle">
                        {ticket.category || "General"} · {formatRelative(ticket.createdAt)}
                      </p>
                    </div>
                    <StatusBadge meta={ticketStatusMeta[ticket.status]} />
                  </Link>
                </li>
              ))}
              {s && s.recent.tickets.length === 0 ? <li className="px-5 py-6 text-center text-xs text-subtle">No tickets yet.</li> : null}
              {loading ? <LoadingRows /> : null}
            </ListPanel>
          </div>

          {s && (s.listings.removed > 0 || s.users.disabled > 0) ? (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface-muted/60 px-5 py-3 text-xs text-muted">
              <ShieldOff aria-hidden="true" className="size-4 text-error" />
              <span>
                Moderation: <strong className="text-foreground">{s.listings.removed}</strong> listings removed ·{" "}
                <strong className="text-foreground">{s.users.disabled}</strong> accounts disabled ·{" "}
                <strong className="text-foreground">{s.listings.deleted}</strong> listings deleted by sellers
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className="px-5 py-3">
          <Skeleton className="h-9" />
        </li>
      ))}
    </>
  );
}
