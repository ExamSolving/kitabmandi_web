import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { applyRequestAction, getRequestDetail } from "@/server/admin/data/requests";
import { ApiError, handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { docIdSchema, requestActionBody } from "@/server/admin/schemas";

type Context = { params: Promise<{ id: string }> };

/** One request with its offers. */
export async function GET(request: NextRequest, context: Context) {
  return handleApi(async () => {
    await requireAdminApi(request, "listings:read");
    const id = docIdSchema.parse((await context.params).id);
    const detail = await getRequestDetail(id);
    if (!detail) throw new ApiError("NOT_FOUND", "Request not found.");
    return jsonOk(detail);
  });
}

/** Remove (with a reason, optionally telling the student) or restore. */
export async function PATCH(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "listings:write");
    const id = docIdSchema.parse((await context.params).id);
    const body = await parseJsonBody(request, requestActionBody);
    return jsonOk({ request: await applyRequestAction({ session, request }, id, body) });
  });
}
