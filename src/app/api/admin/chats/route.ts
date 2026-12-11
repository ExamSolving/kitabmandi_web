import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { listChats } from "@/server/admin/data/chats";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { listChatsQuery } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "chats:read");
    return jsonOk(await listChats(parseQuery(request, listChatsQuery)));
  });
}
