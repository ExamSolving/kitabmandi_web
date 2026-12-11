"use client";

import { BellOff, BellRing, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import type { AdminUser } from "@/types/admin";

import { usePagedQuery } from "../hooks/use-paged-query";
import { qs } from "../lib/admin-fetch";
import { formatDate, formatRelative } from "../lib/format";
import { adminLinks } from "../lib/links";
import { Badge } from "../ui/badge";
import { DataTable, type Column } from "../ui/data-table";
import { FilterBar, SearchInput } from "../ui/filters";
import { Avatar, PageHeader, Tabs } from "../ui/primitives";

type StatusFilter = "all" | "active" | "disabled";

export function UsersView() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const buildPath = useCallback(
    (cursor: string | null) => `/api/admin/users${qs({ q, status, cursor, pageSize: 30 })}`,
    [q, status],
  );
  const page = usePagedQuery<AdminUser>(buildPath);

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
          </div>
        </div>
      ),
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
          {u.isOnline ? <Badge tone="success" dot>Online</Badge> : null}
        </div>
      ),
    },
    { key: "joined", header: "Joined", cell: (u) => <span className="text-xs text-muted">{formatDate(u.createdAt)}</span> },
    {
      key: "status",
      header: "Status",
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
            Active
          </Badge>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Marketplace"
        title="Users"
        description="Every student with a KitabMandi profile. Open someone to see their listings, chats and tickets, or to disable the account."
      />
      <FilterBar>
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email, phone or uid" />
        <Tabs
          value={status}
          onChange={setStatus}
          items={[
            { value: "all", label: "All" },
            { value: "active", label: "Active" },
            { value: "disabled", label: "Disabled" },
          ]}
        />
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
        emptyTitle={q ? "No matching students" : "No students yet"}
        emptyDescription={
          q ? "Search matches the start of a name (as typed or capitalised), an email prefix, a 10-digit phone number or an exact uid." : undefined
        }
        footer={q ? "Showing up to 50 matches." : "Newest first, by sign-up date."}
      />
    </>
  );
}
