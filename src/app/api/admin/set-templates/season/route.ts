import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { updateSetSeason } from "@/server/admin/data/set-templates";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { setSeasonBody } from "@/server/admin/schemas";

/** Book season (app_config/sets): when the app promotes complete sets on Home. */
export async function PUT(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const body = await parseJsonBody(request, setSeasonBody);
    await updateSetSeason({ session, request }, body);
    return jsonOk({ ok: true });
  });
}
