import "server-only";

import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";

import type { AdminReport, Page, ReportStatus, ReportTargetType } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { invalidateCache } from "../cache";
import { col, countQuery, getManyByIds, paginate } from "../firestore";
import { ApiError } from "../http";
import { mapListing, mapReport, userSummary } from "./mappers";

const FILTERED_LIMIT = 300;

function newestFirst(a: AdminReport, b: AdminReport): number {
  return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
}

/** Adds the reporter, the reported student, their report count and the listing as it is now. */
async function withReportContext(reports: AdminReport[]): Promise<AdminReport[]> {
  if (reports.length === 0) return reports;
  const reportedUids = [...new Set(reports.map((r) => r.reportedUid).filter(Boolean))];
  const [people, listings, counts] = await Promise.all([
    getManyByIds(
      col("users"),
      reports.flatMap((r) => [r.reporterUid, r.reportedUid]),
    ),
    getManyByIds(
      col("listings"),
      reports.map((r) => r.listingId ?? ""),
    ),
    Promise.all(
      reportedUids.map(async (uid) => [uid, await countQuery(col("reports").where("reportedUid", "==", uid))] as const),
    ),
  ]);
  const countByUid = new Map(counts);
  return reports.map((report) => {
    const listingSnap = report.listingId ? listings.get(report.listingId) : undefined;
    const listing = listingSnap ? mapListing(listingSnap as DocumentSnapshot) : null;
    return {
      ...report,
      reporter: userSummary(people.get(report.reporterUid)),
      reported: userSummary(people.get(report.reportedUid)),
      reportsAgainstUser: countByUid.get(report.reportedUid) ?? 0,
      listing: listing ? { id: listing.id, title: listing.title, status: listing.status, image: listing.images[0] ?? null } : null,
    };
  });
}

/**
 * Reports students filed from the app, newest first. Filtered views (a status, a type or one
 * student) use a single equality filter and sort here, so no composite index is needed.
 */
export async function listReports(params: {
  status: "all" | ReportStatus;
  type: "all" | ReportTargetType;
  user?: string;
  pageSize: number;
  cursor?: string;
}): Promise<Page<AdminReport>> {
  const reports = col("reports");

  if (params.user || params.status !== "all" || params.type !== "all") {
    const query = params.user
      ? reports.where("reportedUid", "==", params.user)
      : params.status !== "all"
        ? reports.where("status", "==", params.status)
        : reports.where("targetType", "==", params.type);
    const snap = await query.limit(FILTERED_LIMIT).get();
    const items = snap.docs
      .map(mapReport)
      .filter((r) => params.status === "all" || r.status === params.status)
      .filter((r) => params.type === "all" || r.targetType === params.type)
      .sort(newestFirst);
    return { items: await withReportContext(items), nextCursor: null, pageSize: params.pageSize };
  }

  const page = await paginate(
    reports,
    {
      orderField: "createdAt",
      direction: "desc",
      pageSize: params.pageSize,
      cursor: params.cursor,
      orderValueOf: (doc) => doc.get("createdAt"),
    },
    mapReport,
  );
  return { ...page, items: await withReportContext(page.items) };
}

/** Moves a report through review and keeps an internal note. Students are not notified. */
export async function updateReport(
  ctx: AuditContext,
  id: string,
  input: { status?: ReportStatus; note?: string },
): Promise<AdminReport> {
  const ref = col("reports").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Report not found.");
  const before = mapReport(snap);

  const update: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };
  if (input.status) {
    update.status = input.status;
    if (input.status === "resolved" || input.status === "dismissed") {
      update.resolvedAt = FieldValue.serverTimestamp();
      update.resolvedByEmail = ctx.session.email;
    } else {
      update.resolvedAt = FieldValue.delete();
      update.resolvedByEmail = FieldValue.delete();
    }
  }
  if (input.note !== undefined) update.adminNote = input.note ? input.note : FieldValue.delete();
  await ref.update(update);

  await writeAuditLog(ctx, {
    action: "REPORT_UPDATED",
    targetType: "report",
    targetId: id,
    metadata: {
      from: before.status,
      to: input.status ?? before.status,
      targetType: before.targetType,
      reportedUid: before.reportedUid,
      noteChanged: input.note !== undefined,
    },
  });
  invalidateCache("stats");
  const fresh = mapReport(await ref.get());
  const [report] = await withReportContext([fresh]);
  return report ?? fresh;
}
