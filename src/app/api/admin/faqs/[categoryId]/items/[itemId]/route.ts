import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { deleteFaqItem, updateFaqItem } from "@/server/admin/data/faqs";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { docIdSchema, faqItemPatchBody } from "@/server/admin/schemas";

type Context = { params: Promise<{ categoryId: string; itemId: string }> };

async function ids(context: Context) {
  const params = await context.params;
  return { categoryId: docIdSchema.parse(params.categoryId), itemId: docIdSchema.parse(params.itemId) };
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const { categoryId, itemId } = await ids(context);
    const body = await parseJsonBody(request, faqItemPatchBody);
    return jsonOk({ item: await updateFaqItem({ session, request }, categoryId, itemId, body) });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const { categoryId, itemId } = await ids(context);
    await deleteFaqItem({ session, request }, categoryId, itemId);
    return jsonOk({ ok: true });
  });
}
