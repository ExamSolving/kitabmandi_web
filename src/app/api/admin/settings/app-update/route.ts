import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { getAppUpdateConfig, updateAppUpdateConfig } from "@/server/admin/data/settings";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { appConfigBody } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "settings:read");
    return jsonOk(await getAppUpdateConfig());
  });
}

export async function PUT(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "settings:write");
    const body = await parseJsonBody(request, appConfigBody);
    return jsonOk(await updateAppUpdateConfig({ session, request }, body));
  });
}
