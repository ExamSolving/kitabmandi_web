"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import type { AuditAction, AuditLogEntry } from "@/types/admin";
import { AUDIT_ACTIONS } from "@/types/admin";

import { usePagedQuery } from "../hooks/use-paged-query";
import { qs } from "../lib/admin-fetch";
import { formatDateTime, humanize } from "../lib/format";
import { adminLinks } from "../lib/links";
import { Badge, type BadgeTone } from "../ui/badge";
import { DataTable, type Column } from "../ui/data-table";
import { FilterBar, FilterSelect } from "../ui/filters";
import { IdText, PageHeader } from "../ui/primitives";

function toneOf(action: string): BadgeTone {
  if (/DELETED|DISABLED|REMOVED/.test(action)) return "error";
  if (/VIEWED/.test(action)) return "warning";
  if (/LOGIN|LOGOUT/.test(action)) return "neutral";
  if (/SENT|FEATURED/.test(action)) return "accent";
  return "info";
}

function targetLink(entry: AuditLogEntry): string | null {
  if (entry.targetType === "user") return adminLinks.user(entry.targetId);
  if (entry.targetType === "listing" && !entry.action.endsWith("DELETED")) return adminLinks.listing(entry.targetId);
  if (entry.targetType === "chat" && !entry.action.endsWith("DELETED")) return adminLinks.chat(entry.targetId);
  return null;
}

function summary(metadata: Record<string, unknown>): string {
  return Object.entries(metadata)
    .filter(([, v]) => v !== null && v !== undefined && typeof v !== "object")
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(" · ");
}

export function AuditLogsView() {
  const [action, setAction] = useState<"" | AuditAction>("");
  const buildPath = useCallback(
    (cursor: string | null) => `/api/admin/audit-logs${qs({ action: action || undefined, cursor, pageSize: 40 })}`,
    [action],
  );
  const page = usePagedQuery<AuditLogEntry>(buildPath);

  const columns: Array<Column<AuditLogEntry>> = [
    { key: "when", header: "When", cell: (e) => <span className="text-xs whitespace-nowrap text-muted">{formatDateTime(e.createdAt)}</span> },
    { key: "action", header: "Action", cell: (e) => <Badge tone={toneOf(e.action)}>{humanize(e.action)}</Badge> },
    {
      key: "target",
      header: "Target",
      cell: (e) => {
        const href = targetLink(e);
        return (
          <span className="flex items-center gap-2 text-xs text-muted">
            <span className="capitalize">{e.targetType.replace(/_/g, " ")}</span>
            {href ? (
              <Link href={href} className="hover:underline">
                <IdText value={e.targetId} />
              </Link>
            ) : (
              <IdText value={e.targetId} />
            )}
          </span>
        );
      },
    },
    { key: "actor", header: "By", hideOnMobile: true, cell: (e) => <span className="text-xs text-muted">{e.actorEmail ?? e.actorUid}</span> },
    {
      key: "details",
      header: "Details",
      hideOnMobile: true,
      className: "max-w-[22rem]",
      cell: (e) => <span className="line-clamp-2 text-xs text-subtle">{summary(e.metadata) || "—"}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="App"
        title="Audit log"
        description="Every sign-in and every change made in this portal, newest first. Entries cannot be edited or deleted from the portal or the app."
      />
      <FilterBar>
        <FilterSelect
          label="Action"
          value={action}
          onChange={setAction}
          options={[{ value: "", label: "All actions" }, ...AUDIT_ACTIONS.map((a) => ({ value: a, label: humanize(a) }))]}
        />
      </FilterBar>
      <DataTable
        columns={columns}
        rows={page.items}
        rowKey={(e) => e.id}
        isLoading={page.isLoading}
        error={page.error}
        onRetry={page.refresh}
        hasMore={page.hasMore}
        isLoadingMore={page.isLoadingMore}
        onLoadMore={page.loadMore}
        emptyTitle="No entries yet"
      />
    </>
  );
}
