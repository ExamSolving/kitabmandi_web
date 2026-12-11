import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { applyUserAction, deleteUserCompletely, getUserDetail } from "@/server/admin/data/users";
import { ApiError, handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { deleteUserBody, docIdSchema, userActionBody } from "@/server/admin/schemas";

type Context = { params: Promise<{ uid: string }> };

// Deleting a user with many listings and chats can take a while.
export const maxDuration = 120;

export async function GET(request: NextRequest, context: Context) {
  return handleApi(async () => {
    await requireAdminApi(request, "users:read");
    const uid = docIdSchema.parse((await context.params).uid);
    const detail = await getUserDetail(uid);
    if (!detail) throw new ApiError("NOT_FOUND", "User not found.");
    return jsonOk(detail);
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "users:write");
    const uid = docIdSchema.parse((await context.params).uid);
    const body = await parseJsonBody(request, userActionBody);
    const user = await applyUserAction({ session, request }, uid, body.action, body.reason ?? null);
    return jsonOk({ user });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "users:delete");
    const uid = docIdSchema.parse((await context.params).uid);
    const body = await parseJsonBody(request, deleteUserBody);
    const deleted = await deleteUserCompletely({ session, request }, uid, body.reason ?? null);
    return jsonOk({ deleted });
  });
}
