import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { deleteFaqCategory } from "@/server/admin/data/faqs";
import { handleApi, jsonOk } from "@/server/admin/http";
import { docIdSchema } from "@/server/admin/schemas";

type Context = { params: Promise<{ categoryId: string }> };

/** Deletes a category and every question in it. */
export async function DELETE(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const categoryId = docIdSchema.parse((await context.params).categoryId);
    await deleteFaqCategory({ session, request }, categoryId);
    return jsonOk({ ok: true });
  });
}
