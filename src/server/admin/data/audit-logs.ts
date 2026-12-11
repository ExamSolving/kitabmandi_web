import "server-only";

import type { AuditAction, AuditLogEntry, Page } from "@/types/admin";

import { col, paginate } from "../firestore";
import { mapAuditLog } from "./mappers";

export async function listAuditLogs(params: {
  action?: AuditAction;
  pageSize: number;
  cursor?: string;
}): Promise<Page<AuditLogEntry>> {
  if (params.action) {
    // One action type: no composite index needed; newest 300 sorted here.
    const snap = await col("adminAuditLogs").where("action", "==", params.action).limit(300).get();
    const items = snap.docs.map(mapAuditLog).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return { items, nextCursor: null, pageSize: params.pageSize };
  }
  return paginate(
    col("adminAuditLogs"),
    {
      orderField: "createdAt",
      direction: "desc",
      pageSize: params.pageSize,
      cursor: params.cursor,
      orderValueOf: (doc) => doc.get("createdAt"),
    },
    mapAuditLog,
  );
}
