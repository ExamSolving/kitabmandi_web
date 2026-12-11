import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { listListings } from "@/server/admin/data/listings";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { listListingsQuery } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "listings:read");
    return jsonOk(await listListings(parseQuery(request, listListingsQuery)));
  });
}
