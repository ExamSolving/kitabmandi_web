"use client";

import { BookOpen, CheckCircle2, Handshake, HandHelping, Megaphone, RotateCcw, ShieldOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import type { AdminBookRequest, AdminBookRequestDetail, RequestStatus, RequestsResponse } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch, qs } from "../lib/admin-fetch";
import { formatDate, formatDateTime, formatInr, formatNumber, formatPercent, formatRelative, truncate } from "../lib/format";
import { adminLinks } from "../lib/links";
import { useCan } from "../shell/admin-session-context";
import { Badge, type BadgeTone } from "../ui/badge";
import { Button } from "../ui/button";
import { DataTable, type Column } from "../ui/data-table";
import { FilterBar, SearchInput } from "../ui/filters";
import { ConfirmDialog, Modal } from "../ui/modal";
import { Avatar, ErrorState, KeyValueList, ListingThumb, PageHeader, Skeleton, Switch, Tabs } from "../ui/primitives";
import { StatCard, StatGrid } from "../ui/stat-card";
import { useToast } from "../ui/toast";

type View = RequestStatus | "all";

const STATUS_META: Record<RequestStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Open", tone: "success" },
  fulfilled: { label: "Found", tone: "primary" },
  expired: { label: "Expired", tone: "neutral" },
  closed: { label: "Closed", tone: "neutral" },
  removed: { label: "Removed", tone: "error" },
};

function categoryLabel(r: AdminBookRequest): string {
  const { main, sub, child } = r.category;
  if (!sub) return main || "—";
  return child ? `${sub} · ${child}` : sub;
}

export function RequestsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState<View>("active");
  const [q, setQ] = useState("");
  const openId = searchParams.get("open");

  const { data, error, isLoading, refetch } = useAdminQuery<RequestsResponse>(`/api/admin/requests${qs({ status: view, q })}`);
  const counts = data?.counts;

  const open = (id: string | null) =>
    router.replace(id ? `${adminRoutes.requests}?open=${encodeURIComponent(id)}` : adminRoutes.requests, { scroll: false });

  const closedOut = counts ? counts.fulfilled + counts.expired + counts.closed : 0;
  const offers = data?.items.reduce((sum, r) => sum + r.offerCount, 0) ?? 0;

  const columns: Array<Column<AdminBookRequest>> = [
    {
      key: "request",
      header: "Request",
      cell: (r) => (
        <div className="min-w-0 max-w-[17rem] lg:max-w-[24rem]">
          <p className="truncate font-medium text-foreground">{r.title}</p>
          <p className="truncate text-xs text-subtle">
            {[r.author, categoryLabel(r)].filter(Boolean).join(" · ")}
          </p>
        </div>
      ),
    },
    {
      key: "requester",
      header: "Student",
      hideOnMobile: true,
      cell: (r) => (
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={r.requester?.name ?? r.userName} src={r.requester?.photoUrl} seed={r.uid} size={30} />
          <div className="min-w-0">
            <p className="truncate text-sm text-foreground">{r.requester?.name ?? (r.userName || "Deleted user")}</p>
            <p className="truncate text-xs text-subtle">{r.city || "—"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "budget",
      header: "Budget",
      hideOnMobile: true,
      cell: (r) => <span className="text-sm text-muted tabular-nums">{r.maxPrice > 0 ? formatInr(r.maxPrice) : "Open"}</span>,
    },
    {
      key: "offers",
      header: "Offers",
      align: "right",
      cell: (r) => <span className="text-sm text-foreground tabular-nums">{formatNumber(r.offerCount)}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge tone={STATUS_META[r.status].tone} dot>
          {STATUS_META[r.status].label}
        </Badge>
      ),
    },
    {
      key: "posted",
      header: "Posted",
      align: "right",
      cell: (r) => <span className="text-xs whitespace-nowrap text-subtle">{formatRelative(r.createdAt)}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Marketplace"
        title="Book requests"
        description="Books students asked for (“I need this book”). Sellers who have one offer a listing, and the app tells the student when a matching book is listed nearby. Requests close after 30 days unless renewed."
      />

      <StatGrid className="mb-6">
        <StatCard label="Open requests" value={counts?.active} icon={Megaphone} tone="accent" isLoading={isLoading && !data} />
        <StatCard
          label="Found"
          value={counts?.fulfilled}
          hint={counts && closedOut > 0 ? `${formatPercent(counts.fulfilled / closedOut)} of finished requests` : "Marked “I got the book”"}
          icon={CheckCircle2}
          tone="success"
          isLoading={isLoading && !data}
        />
        <StatCard
          label="Offers received"
          value={data ? offers : null}
          hint="On the requests in this tab"
          icon={Handshake}
          tone="primary"
          isLoading={isLoading && !data}
        />
        <StatCard label="All requests" value={counts?.all} hint={data?.truncated ? "Newest 1,000" : undefined} icon={HandHelping} tone="info" isLoading={isLoading && !data} />
      </StatGrid>

      <FilterBar>
        <Tabs
          label="Status"
          value={view}
          onChange={setView}
          items={[
            { value: "active", label: "Open", count: counts?.active },
            { value: "fulfilled", label: "Found", count: counts?.fulfilled },
            { value: "expired", label: "Expired", count: counts?.expired },
            { value: "closed", label: "Closed", count: counts?.closed },
            { value: "removed", label: "Removed", count: counts?.removed },
            { value: "all", label: "All", count: counts?.all },
          ]}
        />
        <SearchInput value={q} onChange={setQ} placeholder="Search title, author, student, city…" className="w-full sm:w-72" />
      </FilterBar>

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(r) => r.id}
        isLoading={isLoading && !data}
        error={error}
        onRetry={refetch}
        onRowClick={(r) => open(r.id)}
        emptyTitle={q ? "No requests match" : view === "active" ? "No open requests" : "Nothing here"}
        emptyDescription={view === "active" && !q ? "Students post requests from Home or when a search finds nothing." : undefined}
      />

      {openId ? <RequestDialog id={openId} onClose={() => open(null)} onChanged={refetch} /> : null}
    </>
  );
}

function RequestDialog({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { toast } = useToast();
  const canWrite = useCan("listings:write");
  const { data, error, isLoading, refetch } = useAdminQuery<AdminBookRequestDetail>(`/api/admin/requests/${encodeURIComponent(id)}`);
  const [confirm, setConfirm] = useState<"remove" | "restore" | null>(null);
  const [notify, setNotify] = useState(true);

  const action = useAdminMutation((input: { action: "remove" | "restore"; reason: string }) =>
    adminFetch<{ request: AdminBookRequest }>(`/api/admin/requests/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body:
        input.action === "remove"
          ? { action: "remove", reason: input.reason, notifyRequester: notify }
          : { action: "restore", reason: input.reason || undefined },
    }),
  );

  const run = async (kind: "remove" | "restore", reason: string) => {
    try {
      await action.mutate({ action: kind, reason });
      toast({ title: kind === "remove" ? "Request removed" : "Request restored", tone: "success" });
      setConfirm(null);
      refetch();
      onChanged();
    } catch (err) {
      toast({ title: "Action failed", description: (err as Error).message, tone: "error" });
    }
  };

  const r = data?.request;

  return (
    <>
      <Modal
        open
        size="lg"
        onClose={action.isPending ? () => undefined : onClose}
        title={r ? r.title : "Book request"}
        description={r ? `Posted ${formatDateTime(r.createdAt)}${r.city ? ` · ${r.city}` : ""}` : undefined}
        footer={
          r && canWrite ? (
            r.status === "removed" ? (
              <Button size="sm" variant="secondary" onClick={() => setConfirm("restore")}>
                <RotateCcw aria-hidden="true" /> Restore
              </Button>
            ) : (
              <Button size="sm" variant="danger" onClick={() => setConfirm("remove")}>
                <ShieldOff aria-hidden="true" /> Remove
              </Button>
            )
          ) : null
        }
      >
        {isLoading && !data ? (
          <div className="space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-40" />
          </div>
        ) : error && !data ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : r ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_META[r.status].tone} dot>
                {STATUS_META[r.status].label}
              </Badge>
              {r.status === "active" && r.expiresAt ? <span className="text-xs text-subtle">Closes {formatDate(r.expiresAt)}</span> : null}
              {r.fulfilledAt ? <span className="text-xs text-subtle">Found {formatDate(r.fulfilledAt)}</span> : null}
            </div>

            {r.moderation ? (
              <p className="rounded-xl bg-error-soft px-4 py-3 text-sm text-error">
                Removed{r.moderation.byEmail ? ` by ${r.moderation.byEmail}` : ""}
                {r.moderation.at ? ` on ${formatDateTime(r.moderation.at)}` : ""}: {r.moderation.reason}
              </p>
            ) : null}

            <KeyValueList
              items={[
                {
                  label: "Student",
                  value: (
                    <Link href={adminLinks.user(r.uid)} className="inline-flex items-center gap-2 font-medium text-primary hover:underline">
                      <Avatar name={r.requester?.name ?? r.userName} src={r.requester?.photoUrl} seed={r.uid} size={22} />
                      {r.requester?.name ?? (r.userName || "Deleted user")}
                    </Link>
                  ),
                },
                { label: "Author / publisher", value: r.author || "—" },
                { label: "Category", value: categoryLabel(r) },
                { label: "Budget", value: r.maxPrice > 0 ? `Up to ${formatInr(r.maxPrice)}` : "Open to offers" },
                { label: "Area", value: [r.area, r.city].filter(Boolean).join(", ") || "—" },
                { label: "Offers", value: formatNumber(r.offerCount) },
              ]}
            />

            {r.note ? (
              <div className="rounded-xl bg-surface-muted p-4">
                <p className="text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">Details from the student</p>
                <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground">{r.note}</p>
              </div>
            ) : null}

            <div>
              <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">
                Offers ({data.offers.length})
              </p>
              {data.offers.length === 0 ? (
                <p className="text-sm text-subtle">No offers yet.</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {data.offers.map((o) => (
                    <li key={o.sellerUid}>
                      <Link href={adminLinks.listing(o.listingId)} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted/60">
                        <ListingThumb src={o.listingImage} size={40} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">{o.listingTitle || "Listing"}</p>
                          <p className="truncate text-xs text-subtle">
                            {formatInr(o.price)} · {o.sellerName || "Seller"} · {formatRelative(o.createdAt)}
                            {o.message ? ` · “${truncate(o.message, 60)}”` : ""}
                          </p>
                        </div>
                        {o.source === "match" ? <Badge tone="accent">Matched</Badge> : <Badge tone="info">Offered</Badge>}
                        <BookOpen aria-hidden="true" className="size-4 text-subtle" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirm === "remove"}
        onClose={() => setConfirm(null)}
        onConfirm={(reason) => run("remove", reason)}
        title="Remove this request?"
        description="It disappears for everyone else, and the student can no longer edit or renew it. You can restore it later."
        confirmLabel="Remove request"
        destructive
        withReason
        reasonRequired
        reasonLabel="Reason (shown to the student and saved in the audit log)"
        isPending={action.isPending}
      >
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-3">
          <p className="text-sm text-foreground">Tell the student in the app</p>
          <Switch checked={notify} onChange={setNotify} label="Notify the student" />
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "restore"}
        onClose={() => setConfirm(null)}
        onConfirm={(reason) => run("restore", reason)}
        title="Restore this request?"
        description="It goes back to the status it had before it was removed."
        confirmLabel="Restore"
        withReason
        isPending={action.isPending}
      />
    </>
  );
}
