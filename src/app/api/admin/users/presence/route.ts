import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { getUsersPresence } from "@/server/admin/data/users";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { usersPresenceQuery } from "@/server/admin/schemas";

/** Live "last active" for the users on screen plus headline activity counts (polled every 30 s). */
export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "users:read");
    const { uids } = parseQuery(request, usersPresenceQuery);
    return jsonOk(await getUsersPresence(uids));
  });
}
