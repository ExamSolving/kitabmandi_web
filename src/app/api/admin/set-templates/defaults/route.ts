import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { addDefaultSetTemplates } from "@/server/admin/data/set-templates";
import { handleApi, jsonOk } from "@/server/admin/http";

/** Adds the built-in CBSE book lists that are missing (never overwrites existing ones). */
export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    return jsonOk(await addDefaultSetTemplates({ session, request }));
  });
}
