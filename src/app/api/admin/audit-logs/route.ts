import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { listAuditLogs } from "@/server/admin/data/audit-logs";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { listAuditLogsQuery } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "audit:read");
    return jsonOk(await listAuditLogs(parseQuery(request, listAuditLogsQuery)));
  });
}
