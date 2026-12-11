import type { NextRequest } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { deleteChat, getChatDetail } from "@/server/admin/data/chats";
import { ApiError, handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { docIdSchema } from "@/server/admin/schemas";

type Context = { params: Promise<{ id: string }> };

/** Reading a conversation is audited (CHAT_VIEWED). */
export async function GET(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "chats:read");
    const id = docIdSchema.parse((await context.params).id);
    const detail = await getChatDetail({ session, request }, id);
    if (!detail) throw new ApiError("NOT_FOUND", "Conversation not found.");
    return jsonOk(detail);
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "chats:write");
    const id = docIdSchema.parse((await context.params).id);
    const body = await parseJsonBody(request, z.object({ reason: z.string().trim().max(500).optional() }));
    await deleteChat({ session, request }, id, body.reason || null);
    return jsonOk({ ok: true });
  });
}
