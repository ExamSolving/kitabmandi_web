import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { createSetTemplate, listSetTemplates } from "@/server/admin/data/set-templates";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { setTemplateBody } from "@/server/admin/schemas";

/** Every book list (with how many live sets use each) and the book-season setting. */
export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "content:read");
    return jsonOk(await listSetTemplates());
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const body = await parseJsonBody(request, setTemplateBody);
    return jsonOk({ template: await createSetTemplate({ session, request }, body) });
  });
}
