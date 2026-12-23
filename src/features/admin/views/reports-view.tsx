"use client";

import { BookOpen, Flag, MessagesSquare, Save, UserRound, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useId, useState } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import type { AdminReport, ReportStatus, ReportTargetType } from "@/types/admin";
import { REPORT_STATUSES, reportReasonLabel } from "@/types/admin";

import { useAdminMutation } from "../hooks/use-admin-query";
import { usePagedQuery } from "../hooks/use-paged-query";
import { adminFetch, qs } from "../lib/admin-fetch";
import { formatDateTime, formatRelative, truncate } from "../lib/format";
import { adminLinks } from "../lib/links";
import { useCan } from "../shell/admin-session-context";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { DataTable, type Column } from "../ui/data-table";
import { FilterBar, FilterSelect } from "../ui/filters";
import { Modal } from "../ui/modal";
import { Avatar, FieldRow, InlineSpinner, KeyValueList, ListingThumb, PageHeader, Select, Tabs, TextArea } from "../ui/primitives";
import { StatusBadge, listingStatusMeta, reportStatusMeta } from "../ui/status";
import { useToast } from "../ui/toast";

type StatusFilter = "all" | ReportStatus;
type TypeFilter = "all" | ReportTargetType;

const TYPE_OPTIONS: Array<{ value: TypeFilter; label: string }> = [
  { value: "all", label: "All reports" },
  { value: "listing", label: "Listings" },
  { value: "chat", label: "People (from chat)" },
  { value: "user", label: "People (profile)" },
  { value: "request", label: "Book requests" },
];

const TYPE_LABELS: Record<ReportTargetType, string> = { listing: "Listing", chat: "Chat", user: "Profile", request: "Book request" };

/** The app sends Flutter's platform name ("android", "iOS"). */
function platformLabel(platform: string | null): string {
  if (!platform) return "";
  if (platform.toLowerCase() === "ios") return "iPhone";
  return platform.charAt(0).toUpperCase() + platform.slice(1);
}

/** Several reports against one person is the signal worth acting on. */
function RepeatBadge({ count }: { count: number }) {
  if (count < 2) return null;
  return <Badge tone={count >= 3 ? "error" : "warning"}>{count} reports</Badge>;
}

function subjectOf(r: AdminReport): { title: string; subtitle: string } {
  const person = r.reported?.name ?? "Unknown student";
  if (r.targetType === "listing") {
    return { title: r.listing?.title ?? r.listingTitle ?? "Deleted listing", subtitle: `Listing by ${person}` };
  }
  if (r.targetType === "request") {
    return { title: r.listingTitle ?? "Book request", subtitle: `Book request by ${person}` };
  }
  return { title: person, subtitle: r.listingTitle ? `${TYPE_LABELS[r.targetType]} · about "${truncate(r.listingTitle, 40)}"` : TYPE_LABELS[r.targetType] };
}

export function ReportsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<StatusFilter>("open");
  const [type, setType] = useState<TypeFilter>("all");
  const openId = searchParams.get("open");
  const userFilter = searchParams.get("user");

  const buildPath = useCallback(
    (cursor: string | null) => `/api/admin/reports${qs({ status, type, user: userFilter, cursor, pageSize: 30 })}`,
    [status, type, userFilter],
  );
  const page = usePagedQuery<AdminReport>(buildPath);
  const selected = openId ? (page.items.find((r) => r.id === openId) ?? null) : null;
  const filteredPerson = userFilter ? page.items.find((r) => r.reportedUid === userFilter)?.reported : null;

  const navigate = (params: { open?: string | null; user?: string | null }) => {
    const next = new URLSearchParams();
    const user = params.user !== undefined ? params.user : userFilter;
    if (user) next.set("user", user);
    if (params.open) next.set("open", params.open);
    const query = next.toString();
    router.replace(query ? `${adminRoutes.reports}?${query}` : adminRoutes.reports, { scroll: false });
  };

  const columns: Array<Column<AdminReport>> = [
    {
      key: "subject",
      header: "Reported",
      cell: (r) => {
        const subject = subjectOf(r);
        return (
          <div className="flex min-w-0 items-center gap-3">
            {r.targetType === "listing" ? (
              <ListingThumb src={r.listing?.image} size={40} />
            ) : (
              <Avatar name={r.reported?.name ?? "?"} src={r.reported?.photoUrl} seed={r.reportedUid} size={40} />
            )}
            <div className="min-w-0 max-w-[15rem] lg:max-w-[20rem]">
              <p className="truncate font-medium text-foreground">{subject.title}</p>
              <p className="truncate text-xs text-subtle">{subject.subtitle}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: "reason",
      header: "Reason",
      cell: (r) => (
        <div className="min-w-0 max-w-[13rem] lg:max-w-[18rem]">
          <p className="truncate text-sm text-foreground">{reportReasonLabel(r.reason)}</p>
          {r.details ? <p className="truncate text-xs text-subtle">{truncate(r.details, 60)}</p> : null}
        </div>
      ),
    },
    {
      key: "repeat",
      header: "History",
      hideOnMobile: true,
      cell: (r) => (r.reportsAgainstUser >= 2 ? <RepeatBadge count={r.reportsAgainstUser} /> : <span className="text-xs text-subtle">First report</span>),
    },
    { key: "status", header: "Status", cell: (r) => <StatusBadge meta={reportStatusMeta[r.status]} /> },
    { key: "created", header: "Filed", align: "right", cell: (r) => <span className="text-xs whitespace-nowrap text-subtle">{formatRelative(r.createdAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Support"
        title="Reports"
        description="Listings and people students reported from the app. Review open reports promptly: remove a listing or disable an account from its page, then resolve the report here."
      />
      {userFilter ? (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm">
          <Flag aria-hidden="true" className="size-4 text-error" />
          <span className="text-muted">
            Every report against <span className="font-medium text-foreground">{filteredPerson?.name ?? "this student"}</span>
          </span>
          <Link href={adminLinks.user(userFilter)} className="text-xs font-medium text-primary hover:underline">
            Open student
          </Link>
          <button
            type="button"
            onClick={() => navigate({ user: null, open: null })}
            className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted hover:bg-surface-muted hover:text-foreground"
          >
            <X aria-hidden="true" className="size-3.5" /> Clear
          </button>
        </div>
      ) : null}
      <FilterBar>
        <Tabs
          value={status}
          onChange={setStatus}
          label="Status"
          items={[
            { value: "open", label: "Open" },
            { value: "reviewing", label: "Reviewing" },
            { value: "resolved", label: "Resolved" },
            { value: "dismissed", label: "Dismissed" },
            { value: "all", label: "All" },
          ]}
        />
        <FilterSelect label="Report type" value={type} onChange={setType} options={TYPE_OPTIONS} />
      </FilterBar>
      <DataTable
        columns={columns}
        rows={page.items}
        rowKey={(r) => r.id}
        isLoading={page.isLoading}
        error={page.error}
        onRetry={page.refresh}
        hasMore={page.hasMore}
        isLoadingMore={page.isLoadingMore}
        onLoadMore={page.loadMore}
        onRowClick={(r) => navigate({ open: r.id })}
        emptyTitle={status === "open" ? "No open reports" : "No reports here"}
        emptyDescription="When a student reports a listing or a person in the app, it appears here."
        footer="Newest first. Students are never told who reported them."
      />
      {selected ? (
        <ReportDialog
          key={selected.id}
          report={selected}
          onClose={() => navigate({ open: null })}
          onSaved={(report) => page.replaceItem((r) => r.id === report.id, report)}
        />
      ) : null}
    </>
  );
}

function PersonLink({ uid, name, photoUrl }: { uid: string; name: string | undefined; photoUrl: string | null | undefined }) {
  if (!uid) return <span className="text-subtle">Unknown</span>;
  return (
    <Link href={adminLinks.user(uid)} className="inline-flex min-w-0 items-center gap-2 font-medium text-primary hover:underline">
      <Avatar name={name ?? "?"} src={photoUrl} seed={uid} size={22} />
      <span className="truncate">{name ?? "Deleted account"}</span>
    </Link>
  );
}

function ReportDialog({ report, onClose, onSaved }: { report: AdminReport; onClose: () => void; onSaved: (report: AdminReport) => void }) {
  const { toast } = useToast();
  const canWrite = useCan("reports:write");
  const canChats = useCan("chats:read");
  const statusId = useId();
  const noteId = useId();
  const [status, setStatus] = useState<ReportStatus>(report.status === "open" ? "reviewing" : report.status);
  const [note, setNote] = useState(report.adminNote ?? "");
  const save = useAdminMutation((body: Record<string, unknown>) =>
    adminFetch<{ report: AdminReport }>(`/api/admin/reports/${encodeURIComponent(report.id)}`, { method: "PATCH", body }),
  );

  const statusChanged = status !== report.status;
  const noteChanged = note.trim() !== (report.adminNote ?? "");
  const submit = async (nextStatus: ReportStatus = status) => {
    try {
      const result = await save.mutate({
        status: nextStatus !== report.status ? nextStatus : undefined,
        note: noteChanged ? note.trim() : undefined,
      });
      onSaved(result.report);
      toast({ title: `Report ${reportStatusMeta[result.report.status].label.toLowerCase()}`, tone: "success" });
      onClose();
    } catch (err) {
      toast({ title: "Could not update the report", description: (err as Error).message, tone: "error" });
    }
  };

  const listingId = report.listing?.id ?? report.listingId;

  return (
    <Modal
      open
      onClose={save.isPending ? () => undefined : onClose}
      title={reportReasonLabel(report.reason)}
      description={`${TYPE_LABELS[report.targetType]} report · filed ${formatDateTime(report.createdAt)}${report.platform ? ` · ${platformLabel(report.platform)}` : ""}`}
      size="lg"
      footer={
        canWrite ? (
          <>
            <Button variant="secondary" size="sm" onClick={onClose} disabled={save.isPending}>
              Close
            </Button>
            {report.status !== "dismissed" ? (
              <Button variant="secondary" size="sm" onClick={() => submit("dismissed")} disabled={save.isPending}>
                Dismiss
              </Button>
            ) : null}
            <Button size="sm" onClick={() => submit()} disabled={(!statusChanged && !noteChanged) || save.isPending}>
              {save.isPending ? <InlineSpinner /> : <Save aria-hidden="true" />}
              Save
            </Button>
          </>
        ) : null
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge meta={reportStatusMeta[report.status]} />
          <RepeatBadge count={report.reportsAgainstUser} />
          {report.reportsAgainstUser >= 2 ? (
            <Link
              href={adminLinks.reportsAgainst(report.reportedUid)}
              onClick={onClose}
              className="text-xs font-medium text-primary hover:underline"
            >
              See all reports against them
            </Link>
          ) : null}
        </div>

        <div className="rounded-xl bg-surface-muted p-4">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">What the student wrote</p>
          <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground">{report.details || "No details, only the reason."}</p>
        </div>

        <KeyValueList
          items={[
            {
              label: report.targetType === "listing" ? "Seller" : report.targetType === "request" ? "Requested by" : "Reported person",
              value: <PersonLink uid={report.reportedUid} name={report.reported?.name} photoUrl={report.reported?.photoUrl} />,
            },
            {
              label: "Reported by",
              value: <PersonLink uid={report.reporterUid} name={report.reporter?.name} photoUrl={report.reporter?.photoUrl} />,
            },
            ...(report.targetType === "request"
              ? [
                  {
                    label: "Book request",
                    value: (
                      <Link href={adminLinks.request(report.targetId)} onClick={onClose} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                        <BookOpen aria-hidden="true" className="size-3.5" /> {truncate(report.listingTitle ?? "Open request", 48)}
                      </Link>
                    ),
                  },
                ]
              : []),
            {
              label: "Listing",
              value: listingId ? (
                report.listing ? (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <Link href={adminLinks.listing(report.listing.id)} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                      <BookOpen aria-hidden="true" className="size-3.5" /> {truncate(report.listing.title, 48)}
                    </Link>
                    <StatusBadge meta={listingStatusMeta[report.listing.status]} />
                  </span>
                ) : (
                  <span className="text-subtle">{report.listingTitle ? `"${truncate(report.listingTitle, 48)}" (no longer exists)` : "No longer exists"}</span>
                )
              ) : (
                "—"
              ),
            },
            {
              label: "Conversation",
              value:
                report.chatId && canChats ? (
                  <Link href={adminLinks.chat(report.chatId)} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    <MessagesSquare aria-hidden="true" className="size-3.5" /> Open chat
                  </Link>
                ) : report.chatId ? (
                  <span className="text-subtle">Needs chat access</span>
                ) : (
                  "—"
                ),
            },
          ]}
        />

        {report.resolvedAt ? (
          <p className="text-xs text-subtle">
            {reportStatusMeta[report.status].label} {formatDateTime(report.resolvedAt)}
            {report.resolvedByEmail ? ` by ${report.resolvedByEmail}` : ""}
          </p>
        ) : null}

        {canWrite ? (
          <>
            <div className="rounded-xl border border-border px-4 py-3 text-xs leading-relaxed text-muted">
              <span className="font-semibold text-foreground">To act on it:</span> open the listing to remove it, or open the{" "}
              <Link href={adminLinks.user(report.reportedUid)} className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
                <UserRound aria-hidden="true" className="size-3" /> student
              </Link>{" "}
              to disable the account. Then mark this report resolved.
            </div>
            <FieldRow label="Status" htmlFor={statusId}>
              <Select id={statusId} value={status} onChange={(e) => setStatus(e.target.value as ReportStatus)} className="w-full sm:w-60">
                {REPORT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {reportStatusMeta[s].label}
                  </option>
                ))}
              </Select>
            </FieldRow>
            <FieldRow label="Staff note" htmlFor={noteId} hint="Only staff see this. Say what you checked and what you did.">
              <TextArea
                id={noteId}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="e.g. Listing removed: photo shows a photocopied book."
              />
            </FieldRow>
          </>
        ) : report.adminNote ? (
          <div className="rounded-xl border border-border p-4">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">Staff note</p>
            <p className="mt-1.5 text-sm whitespace-pre-wrap text-foreground">{report.adminNote}</p>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
