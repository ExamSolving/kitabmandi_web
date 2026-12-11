import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { applyListingAction, deleteListingCompletely, getListingDetail } from "@/server/admin/data/listings";
import { ApiError, handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { deleteListingBody, docIdSchema, listingPatchBody } from "@/server/admin/schemas";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  return handleApi(async () => {
    await requireAdminApi(request, "listings:read");
    const id = docIdSchema.parse((await context.params).id);
    const detail = await getListingDetail(id);
    if (!detail) throw new ApiError("NOT_FOUND", "Listing not found.");
    return jsonOk(detail);
  });
}

export async function PATCH(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "listings:write");
    const id = docIdSchema.parse((await context.params).id);
    const body = await parseJsonBody(request, listingPatchBody);
    const listing = await applyListingAction({ session, request }, id, body);
    return jsonOk({ listing });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "listings:delete");
    const id = docIdSchema.parse((await context.params).id);
    const body = await parseJsonBody(request, deleteListingBody);
    const deleted = await deleteListingCompletely({ session, request }, id, body.reason ?? null);
    return jsonOk({ deleted });
  });
}
