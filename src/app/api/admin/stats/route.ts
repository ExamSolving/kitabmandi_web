import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { getDashboardStats } from "@/server/admin/data/stats";
import { handleApi, jsonOk } from "@/server/admin/http";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "stats:read");
    return jsonOk(await getDashboardStats());
  });
}
