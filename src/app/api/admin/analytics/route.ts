import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { getAnalytics } from "@/server/admin/data/analytics";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { analyticsQuery } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "analytics:read");
    return jsonOk(await getAnalytics(parseQuery(request, analyticsQuery)));
  });
}
