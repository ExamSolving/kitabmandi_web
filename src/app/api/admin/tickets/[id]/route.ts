import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { updateTicket } from "@/server/admin/data/tickets";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { docIdSchema, ticketPatchBody } from "@/server/admin/schemas";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "tickets:write");
    const id = docIdSchema.parse((await context.params).id);
    const body = await parseJsonBody(request, ticketPatchBody);
    const ticket = await updateTicket({ session, request }, id, body);
    return jsonOk({ ticket });
  });
}
