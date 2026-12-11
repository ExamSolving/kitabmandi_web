import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { listTickets } from "@/server/admin/data/tickets";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { listTicketsQuery } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "tickets:read");
    return jsonOk(await listTickets(parseQuery(request, listTicketsQuery)));
  });
}
