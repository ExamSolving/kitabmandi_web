import type { ListingStatus, ReportStatus, TicketStatus } from "@/types/admin";

import { Badge, type BadgeTone } from "./badge";

export type StatusMeta = { label: string; tone: BadgeTone };

export const listingStatusMeta: Record<ListingStatus, StatusMeta> = {
  active: { label: "Live", tone: "success" },
  sold: { label: "Sold", tone: "info" },
  removed: { label: "Removed by admin", tone: "error" },
  deleted: { label: "Deleted by seller", tone: "neutral" },
};

export const ticketStatusMeta: Record<TicketStatus, StatusMeta> = {
  open: { label: "Open", tone: "warning" },
  in_progress: { label: "In progress", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
};

export const reportStatusMeta: Record<ReportStatus, StatusMeta> = {
  open: { label: "Open", tone: "error" },
  reviewing: { label: "Reviewing", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
  dismissed: { label: "Dismissed", tone: "neutral" },
};

export function priorityMeta(priority: string): StatusMeta {
  const value = priority.toLowerCase();
  if (value === "high") return { label: "High", tone: "error" };
  if (value === "medium") return { label: "Medium", tone: "warning" };
  if (value === "low") return { label: "Low", tone: "neutral" };
  return { label: priority || "—", tone: "neutral" };
}

export function StatusBadge({ meta }: { meta: StatusMeta }) {
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}
