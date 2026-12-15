import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { addMissingAdsParameters, getAdsConfig, updateAdsConfig } from "@/server/admin/data/settings";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { adsAddMissingBody, adsConfigBody } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "settings:read");
    return jsonOk(await getAdsConfig());
  });
}

export async function PUT(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "settings:write");
    const body = await parseJsonBody(request, adsConfigBody);
    return jsonOk(await updateAdsConfig({ session, request }, body));
  });
}

/** Adds the ads_* parameters this app version reads but Remote Config doesn't have yet. */
export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "settings:write");
    const body = await parseJsonBody(request, adsAddMissingBody);
    return jsonOk(await addMissingAdsParameters({ session, request }, body));
  });
}
