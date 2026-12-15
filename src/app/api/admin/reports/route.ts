import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { listReports } from "@/server/admin/data/reports";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { listReportsQuery } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "reports:read");
    return jsonOk(await listReports(parseQuery(request, listReportsQuery)));
  });
}
