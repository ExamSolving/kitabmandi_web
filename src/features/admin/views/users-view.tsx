"use client";

import { ArrowDownUp, BellOff, BellRing, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { cn } from "@/lib/cn";
import type { AdminUser, UserActivityFilter, UserActivitySummary, UserPresence, UserSort } from "@/types/admin";

import { usePagedQuery } from "../hooks/use-paged-query";
import { useNow, useUserPresence } from "../hooks/use-user-presence";
import { qs } from "../lib/admin-fetch";
import { formatDate, formatNumber, formatRelative } from "../lib/format";
import { adminLinks } from "../lib/links";
import { Badge } from "../ui/badge";
import { DataTable, type Column } from "../ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "../ui/filters";
import { LastActive, LiveDot } from "../ui/last-active";
import { Avatar, PageHeader, Tabs } from "../ui/primitives";

type StatusFilter = "all" | "active" | "disabled";

const SORT_OPTIONS: Array<{ value: UserSort; label: string }> = [
  { value: "newest", label: "Newest first" },
  { value: "recent", label: "Recently active" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
];

const ACTIVITY_OPTIONS: Array<{ value: UserActivityFilter; label: string }> = [
  { value: "any", label: "Any activity" },
  { value: "now", label: "Active now" },
  { value: "24h", label: "Active in last 24 hours" },
  { value: "7d", label: "Active in last 7 days" },
  { value: "30d", label: "Active in last 30 days" },
  { value: "inactive30", label: "Inactive 30+ days" },
];

const FOOTER: Record<UserSort, string> = {
  newest: "Newest first, by sign-up date.",
  recent: "Most recently active first.",
  oldest: "Oldest first, by sign-up date.",
  name: "Alphabetical by name.",
};

function presenceOf(user: AdminUser, live: Record<string, UserPresence>): UserPresence {
  return live[user.uid] ?? { lastSeen: user.lastSeen, appOpen: user.appOpen, isOnline: user.isOnline };
}

export function UsersView() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<UserSort>("newest");
  const [activity, setActivity] = useState<UserActivityFilter>("any");

  const buildPath = useCallback(
    (cursor: string | null) => `/api/admin/users${qs({ q, status, sort, activity, cursor, pageSize: 30 })}`,
    [q, status, sort, activity],
  );
  const page = usePagedQuery<AdminUser>(buildPath);

  const uids = useMemo(() => page.items.map((u) => u.uid), [page.items]);
  const presence = useUserPresence(uids);
  const now = useNow() + presence.clockOffsetMs;

  // Activity filters always list the most recently active first (see listUsers on the server).
  const effectiveSort: UserSort = activity === "any" ? sort : "recent";

  const columns: Array<Column<AdminUser>> = [
    {
      key: "user",
      header: "Student",
      cell: (u) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={u.name} src={u.photoUrl} seed={u.uid} />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">{u.name}</p>
            <p className="truncate text-xs text-subtle">{u.email ?? "No email"}</p>
            {/* Phones: last active sits under the name instead of in its own column. */}
            <div className="mt-1 md:hidden">
              <LastActive presence={presenceOf(u, presence.users)} now={now} compact />
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "lastActive",
      header: "Last active",
      hideOnMobile: true,
      cell: (u) => <LastActive presence={presenceOf(u, presence.users)} now={now} />,
    },
    { key: "phone", header: "Phone", hideOnMobile: true, cell: (u) => <span className="tabular-nums">{u.phone ?? "—"}</span> },
    {
      key: "signin",
      header: "Sign-in",
      hideOnMobile: true,
      cell: (u) => <span className="text-xs text-muted capitalize">{u.provider ?? "—"}</span>,
    },
    {
      key: "signals",
      header: "Signals",
      hideOnMobile: true,
      cell: (u) => (
        <div className="flex items-center gap-2 text-subtle">
          {u.pushEnabled ? (
            <BellRing aria-label="Push enabled" className="size-4 text-primary" />
          ) : (
            <BellOff aria-label="No push token" className="size-4" />
          )}
          {u.hasLocation ? <MapPin aria-label="Location shared" className="size-4 text-primary" /> : null}
        </div>
      ),
    },
    { key: "joined", header: "Joined", hideOnMobile: true, cell: (u) => <span className="text-xs text-muted">{formatDate(u.createdAt)}</span> },
    {
      key: "status",
      header: "Account",
      cell: (u) =>
        u.adminDisabled ? (
          <Badge tone="error" dot>
            Disabled
          </Badge>
        ) : u.nextListingAllowedAt ? (
          <Badge tone="warning" dot>
            Can post {formatRelative(u.nextListingAllowedAt)}
          </Badge>
        ) : (
          <Badge tone="success" dot>
            Enabled
          </Badge>
        ),
    },
  ];

  const filtered = Boolean(q) || activity !== "any";

  return (
    <>
      <PageHeader
        eyebrow="Marketplace"
        title="Users"
        description="Every student with a KitabMandi profile and when they last used the app. Open someone to see their listings, chats and tickets, or to disable the account."
      />
      <ActivitySummary summary={presence.summary} activity={activity} onSelect={setActivity} />
      <FilterBar>
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email, phone or uid" />
        <Tabs
          value={status}
          onChange={setStatus}
          items={[
            { value: "all", label: "All" },
            { value: "active", label: "Enabled" },
            { value: "disabled", label: "Disabled" },
          ]}
        />
        <FilterSelect label="Activity" value={activity} onChange={setActivity} options={ACTIVITY_OPTIONS} />
        {activity === "any" ? (
          <FilterSelect label="Sort by" value={sort} onChange={setSort} options={SORT_OPTIONS} />
        ) : (
          <span className="inline-flex h-10 items-center gap-1.5 rounded-full px-2 text-xs text-subtle">
            <ArrowDownUp aria-hidden="true" className="size-3.5" /> Most recently active first
          </span>
        )}
      </FilterBar>
      <DataTable
        columns={columns}
        rows={page.items}
        rowKey={(u) => u.uid}
        isLoading={page.isLoading}
        error={page.error}
        onRetry={page.refresh}
        hasMore={page.hasMore}
        isLoadingMore={page.isLoadingMore}
        onLoadMore={page.loadMore}
        onRowClick={(u) => router.push(adminLinks.user(u.uid))}
        emptyTitle={
          q ? "No matching students" : activity === "now" ? "Nobody is using the app right now" : filtered ? "No students match this filter" : "No students yet"
        }
        emptyDescription={
          q
            ? "Search matches the start of a name (as typed or capitalised), an email prefix, a 10-digit phone number or an exact uid."
            : activity !== "any"
              ? "Activity comes from the app. Students on an older app version only report activity when they open a chat."
              : undefined
        }
        footer={
          <span className="inline-flex flex-wrap items-center gap-x-1.5">
            {q ? "Showing up to 50 matches." : FOOTER[effectiveSort]}
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <LiveDot className="size-1.5" /> Last active updates live
            </span>
          </span>
        }
      />
    </>
  );
}

function ActivitySummary({
  summary,
  activity,
  onSelect,
}: {
  summary: UserActivitySummary | null;
  activity: UserActivityFilter;
  onSelect: (value: UserActivityFilter) => void;
}) {
  const chips: Array<{ value: UserActivityFilter; count: number | undefined; label: string; live?: boolean }> = [
    { value: "now", count: summary?.activeNow, label: "active now", live: true },
    { value: "24h", count: summary?.last24h, label: "active in 24 h" },
    { value: "7d", count: summary?.last7d, label: "active in 7 days" },
  ];
  return (
    <div className="mb-4 flex flex-wrap gap-2" aria-label="Student activity">
      {chips.map((chip) => {
        const selected = activity === chip.value;
        return (
          <button
            key={chip.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(selected ? "any" : chip.value)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] transition-colors",
              selected
                ? "border-primary bg-primary-soft text-primary-soft-foreground"
                : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground",
            )}
          >
            {chip.live ? <LiveDot /> : null}
            <span className="font-semibold text-foreground tabular-nums">
              {chip.count === undefined ? "–" : formatNumber(chip.count)}
            </span>
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
