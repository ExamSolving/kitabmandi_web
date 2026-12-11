"use client";

import { Mail, MessageSquareReply, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useId, useState } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import type { AdminTicket, TicketStatus } from "@/types/admin";
import { TICKET_STATUSES } from "@/types/admin";

import { useAdminMutation } from "../hooks/use-admin-query";
import { usePagedQuery } from "../hooks/use-paged-query";
import { adminFetch, qs } from "../lib/admin-fetch";
import { formatDateTime, formatRelative, truncate } from "../lib/format";
import { adminLinks } from "../lib/links";
import { useCan } from "../shell/admin-session-context";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { DataTable, type Column } from "../ui/data-table";
import { Modal } from "../ui/modal";
import { FieldRow, InlineSpinner, PageHeader, Select, Switch, Tabs, TextArea } from "../ui/primitives";
import { StatusBadge, priorityMeta, ticketStatusMeta } from "../ui/status";
import { useToast } from "../ui/toast";

type StatusFilter = "all" | TicketStatus;

export function TicketsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<StatusFilter>("all");
  const openId = searchParams.get("open");

  const buildPath = useCallback((cursor: string | null) => `/api/admin/tickets${qs({ status, cursor, pageSize: 30 })}`, [status]);
  const page = usePagedQuery<AdminTicket>(buildPath);
  const selected = openId ? (page.items.find((t) => t.id === openId) ?? null) : null;

  const setOpen = (id: string | null) => router.replace(id ? `${adminRoutes.tickets}?open=${encodeURIComponent(id)}` : adminRoutes.tickets, { scroll: false });

  const columns: Array<Column<AdminTicket>> = [
    {
      key: "title",
      header: "Ticket",
      cell: (t) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{t.title}</p>
          <p className="truncate text-xs text-subtle">{truncate(t.description, 70)}</p>
        </div>
      ),
    },
    { key: "category", header: "Category", hideOnMobile: true, cell: (t) => <span className="text-xs text-muted">{t.category || "—"}</span> },
    { key: "priority", header: "Priority", hideOnMobile: true, cell: (t) => <StatusBadge meta={priorityMeta(t.priority)} /> },
    { key: "status", header: "Status", cell: (t) => <StatusBadge meta={ticketStatusMeta[t.status]} /> },
    {
      key: "reply",
      header: "Answered",
      hideOnMobile: true,
      cell: (t) => (t.adminReply ? <Badge tone="success">Replied</Badge> : <span className="text-xs text-subtle">—</span>),
    },
    { key: "created", header: "Raised", align: "right", cell: (t) => <span className="text-xs whitespace-nowrap text-subtle">{formatRelative(t.createdAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Support"
        title="Support tickets"
        description="Tickets students raise from Help & Support in the app. Reply here and they get your answer as a notification."
      />
      <Tabs
        className="mb-5 w-fit"
        value={status}
        onChange={setStatus}
        label="Status"
        items={[
          { value: "all", label: "All" },
          { value: "open", label: "Open" },
          { value: "in_progress", label: "In progress" },
          { value: "resolved", label: "Resolved" },
          { value: "closed", label: "Closed" },
        ]}
      />
      <DataTable
        columns={columns}
        rows={page.items}
        rowKey={(t) => t.id}
        isLoading={page.isLoading}
        error={page.error}
        onRetry={page.refresh}
        hasMore={page.hasMore}
        isLoadingMore={page.isLoadingMore}
        onLoadMore={page.loadMore}
        onRowClick={(t) => setOpen(t.id)}
        emptyTitle="No tickets here"
        emptyDescription="When a student raises a ticket in the app it appears here."
        footer="Newest first."
      />
      {selected ? (
        <TicketDialog
          key={selected.id}
          ticket={selected}
          onClose={() => setOpen(null)}
          onSaved={(ticket) => page.replaceItem((t) => t.id === ticket.id, ticket)}
        />
      ) : null}
    </>
  );
}

function TicketDialog({ ticket, onClose, onSaved }: { ticket: AdminTicket; onClose: () => void; onSaved: (ticket: AdminTicket) => void }) {
  const { toast } = useToast();
  const canWrite = useCan("tickets:write");
  const statusId = useId();
  const replyId = useId();
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [reply, setReply] = useState("");
  const [notify, setNotify] = useState(true);
  const save = useAdminMutation((body: Record<string, unknown>) =>
    adminFetch<{ ticket: AdminTicket }>(`/api/admin/tickets/${encodeURIComponent(ticket.id)}`, { method: "PATCH", body }),
  );

  const changed = status !== ticket.status || reply.trim().length >= 2;
  const submit = async () => {
    try {
      const result = await save.mutate({
        status: status !== ticket.status ? status : undefined,
        reply: reply.trim() || undefined,
        notifyUser: notify,
      });
      onSaved(result.ticket);
      toast({ title: reply.trim() ? "Reply sent" : "Ticket updated", tone: "success" });
      onClose();
    } catch (err) {
      toast({ title: "Could not update the ticket", description: (err as Error).message, tone: "error" });
    }
  };

  return (
    <Modal
      open
      onClose={save.isPending ? () => undefined : onClose}
      title={ticket.title}
      description={`Raised ${formatDateTime(ticket.createdAt)} · ${ticket.category || "General"}`}
      size="lg"
      footer={
        canWrite ? (
          <>
            <Button variant="secondary" size="sm" onClick={onClose} disabled={save.isPending}>
              Close
            </Button>
            <Button size="sm" onClick={submit} disabled={!changed || save.isPending}>
              {save.isPending ? <InlineSpinner /> : <MessageSquareReply aria-hidden="true" />}
              {reply.trim() ? "Send reply" : "Save status"}
            </Button>
          </>
        ) : null
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge meta={ticketStatusMeta[ticket.status]} />
          <StatusBadge meta={priorityMeta(ticket.priority)} />
          <Link href={adminLinks.user(ticket.userId)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            <UserRound aria-hidden="true" className="size-3.5" /> Open student
          </Link>
          {ticket.userEmail ? (
            <a href={`mailto:${ticket.userEmail}?subject=${encodeURIComponent(`Re: ${ticket.title}`)}`} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <Mail aria-hidden="true" className="size-3.5" /> {ticket.userEmail}
            </a>
          ) : null}
        </div>
        <div className="rounded-xl bg-surface-muted p-4">
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">{ticket.description || "No description."}</p>
        </div>
        {ticket.adminReply ? (
          <div className="rounded-xl border border-primary/25 bg-primary-soft p-4">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-primary-soft-foreground uppercase">
              Last reply · {formatDateTime(ticket.repliedAt)}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground">{ticket.adminReply}</p>
          </div>
        ) : null}
        {canWrite ? (
          <>
            <FieldRow label="Status" htmlFor={statusId}>
              <Select id={statusId} value={status} onChange={(e) => setStatus(e.target.value as TicketStatus)} className="w-full sm:w-60">
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {ticketStatusMeta[s].label}
                  </option>
                ))}
              </Select>
            </FieldRow>
            <FieldRow
              label="Reply"
              htmlFor={replyId}
              hint="Sent to the student as an in-app notification and push. An open ticket moves to In progress when you reply."
            >
              <TextArea id={replyId} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={2000} rows={5} placeholder="Write your answer…" />
            </FieldRow>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm text-foreground">
              Notify the student
              <Switch checked={notify} onChange={setNotify} label="Notify the student" />
            </label>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
