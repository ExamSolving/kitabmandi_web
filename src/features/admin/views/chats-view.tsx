"use client";

import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import type { AdminChat } from "@/types/admin";

import { usePagedQuery } from "../hooks/use-paged-query";
import { qs } from "../lib/admin-fetch";
import { formatInr, formatRelative, truncate } from "../lib/format";
import { adminLinks } from "../lib/links";
import { DataTable, type Column } from "../ui/data-table";
import { FilterBar, SearchInput } from "../ui/filters";
import { Avatar, ListingThumb, PageHeader } from "../ui/primitives";

function Person({ name, photo, seed, role }: { name?: string; photo?: string | null; seed: string; role: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Avatar name={name} src={photo} seed={seed} size={28} />
      <div className="min-w-0">
        <p className="truncate text-sm text-foreground">{name ?? "Deleted user"}</p>
        <p className="text-[11px] text-subtle">{role}</p>
      </div>
    </div>
  );
}

export function ChatsView() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const buildPath = useCallback((cursor: string | null) => `/api/admin/chats${qs({ q, cursor, pageSize: 30 })}`, [q]);
  const page = usePagedQuery<AdminChat>(buildPath);

  const columns: Array<Column<AdminChat>> = [
    {
      key: "listing",
      header: "Listing",
      cell: (c) => (
        <div className="flex min-w-0 items-center gap-3">
          <ListingThumb src={c.listingImage} size={32} />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">{c.listingTitle}</p>
            <p className="text-xs text-subtle">{c.price !== null ? formatInr(c.price) : "—"}</p>
          </div>
        </div>
      ),
    },
    { key: "buyer", header: "Buyer", cell: (c) => <Person name={c.buyer?.name} photo={c.buyer?.photoUrl} seed={c.buyerId} role="Buyer" /> },
    {
      key: "seller",
      header: "Seller",
      hideOnMobile: true,
      cell: (c) => <Person name={c.seller?.name} photo={c.seller?.photoUrl} seed={c.sellerId} role="Seller" />,
    },
    {
      key: "last",
      header: "Last message",
      hideOnMobile: true,
      cell: (c) => <span className="text-xs text-muted">{truncate(c.lastMessage || "—", 48)}</span>,
    },
    { key: "when", header: "When", align: "right", cell: (c) => <span className="text-xs whitespace-nowrap text-subtle">{formatRelative(c.lastMessageTime)}</span> },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Marketplace"
        title="Chats"
        description="Buyer–seller conversations. The list shows only metadata; opening a conversation is recorded in the audit log."
      />
      <FilterBar>
        <SearchInput value={q} onChange={setQ} placeholder="Chat id, listing id or user uid" />
        <p className="flex items-center gap-1.5 text-xs text-subtle">
          <Lock aria-hidden="true" className="size-3.5" /> Private conversations — open only to investigate a problem.
        </p>
      </FilterBar>
      <DataTable
        columns={columns}
        rows={page.items}
        rowKey={(c) => c.id}
        isLoading={page.isLoading}
        error={page.error}
        onRetry={page.refresh}
        hasMore={page.hasMore}
        isLoadingMore={page.isLoadingMore}
        onLoadMore={page.loadMore}
        onRowClick={(c) => router.push(adminLinks.chat(c.id))}
        emptyTitle={q ? "No matching conversations" : "No conversations yet"}
        footer={q ? "Showing up to 100 matches." : "Most recent activity first."}
      />
    </>
  );
}
