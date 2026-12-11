import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { listUsers } from "@/server/admin/data/users";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { listUsersQuery } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "users:read");
    return jsonOk(await listUsers(parseQuery(request, listUsersQuery)));
  });
}
