import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { updateReport } from "@/server/admin/data/reports";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { docIdSchema, reportPatchBody } from "@/server/admin/schemas";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "reports:write");
    const id = docIdSchema.parse((await context.params).id);
    const body = await parseJsonBody(request, reportPatchBody);
    const report = await updateReport({ session, request }, id, body);
    return jsonOk({ report });
  });
}
