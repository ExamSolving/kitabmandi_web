import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { createFaqCategory, createFaqItem, listFaqs } from "@/server/admin/data/faqs";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { faqCreateBody } from "@/server/admin/schemas";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "content:read");
    return jsonOk({ categories: await listFaqs() });
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const body = await parseJsonBody(request, faqCreateBody);
    const ctx = { session, request };
    if (body.kind === "category") return jsonOk({ category: await createFaqCategory(ctx, body.name) });
    return jsonOk({ item: await createFaqItem(ctx, body) });
  });
}
