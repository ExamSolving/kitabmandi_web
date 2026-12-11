import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import type { AdminTicket, AuditAction, Page, TicketStatus } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { invalidateCache } from "../cache";
import { paginate, ticketsCol } from "../firestore";
import { ApiError } from "../http";
import { notifyUser } from "../messaging";
import { mapTicket } from "./mappers";

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "open",
  in_progress: "in progress",
  resolved: "resolved",
  closed: "closed",
};

/** Support tickets raised in the app (help_support/tickets/items), newest first. */
export async function listTickets(params: {
  status: "all" | TicketStatus;
  pageSize: number;
  cursor?: string;
}): Promise<Page<AdminTicket>> {
  if (params.status !== "all") {
    // Ticket volumes are small: no composite index, sorted here.
    const snap = await ticketsCol().where("status", "==", params.status).limit(300).get();
    const items = snap.docs.map(mapTicket).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return { items, nextCursor: null, pageSize: params.pageSize };
  }
  return paginate(
    ticketsCol(),
    {
      orderField: "createdAt",
      direction: "desc",
      pageSize: params.pageSize,
      cursor: params.cursor,
      orderValueOf: (doc) => doc.get("createdAt"),
    },
    mapTicket,
  );
}

/** Changes a ticket's status and/or answers it; the user gets the answer as a notification. */
export async function updateTicket(
  ctx: AuditContext,
  id: string,
  input: { status?: TicketStatus; reply?: string; notifyUser: boolean },
): Promise<AdminTicket> {
  const ref = ticketsCol().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Ticket not found.");
  const before = mapTicket(snap);

  const update: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };
  if (input.status) update.status = input.status;
  if (input.reply) {
    update.adminReply = input.reply;
    update.repliedAt = FieldValue.serverTimestamp();
    update.repliedByEmail = ctx.session.email;
    // Answering an open ticket moves it forward unless a status was chosen.
    if (!input.status && before.status === "open") update.status = "in_progress";
  }
  await ref.update(update);

  let notified = false;
  if (input.notifyUser && before.userId) {
    const nextStatus = (update.status as TicketStatus | undefined) ?? before.status;
    const body = input.reply
      ? input.reply.length > 280
        ? `${input.reply.slice(0, 277)}…`
        : input.reply
      : `Your ticket "${before.title}" is now ${STATUS_LABELS[nextStatus]}.`;
    const result = await notifyUser(before.userId, {
      title: input.reply ? `Support reply: ${before.title}`.slice(0, 80) : "Support ticket updated",
      body,
      type: "system",
      payload: { ticket_id: id },
    });
    notified = result.inApp;
  }

  const action: AuditAction = input.reply ? "TICKET_REPLIED" : "TICKET_UPDATED";
  await writeAuditLog(ctx, {
    action,
    targetType: "ticket",
    targetId: id,
    metadata: { from: before.status, to: update.status ?? before.status, replied: Boolean(input.reply), notified },
  });
  invalidateCache("stats");
  return mapTicket(await ref.get());
}
