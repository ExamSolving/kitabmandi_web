import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { listRequests } from "@/server/admin/data/requests";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { listRequestsQuery } from "@/server/admin/schemas";

/** Book requests by status, with counts for every status. */
export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "listings:read");
    return jsonOk(await listRequests(parseQuery(request, listRequestsQuery)));
  });
}
