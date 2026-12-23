import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { deleteSetTemplate, updateSetTemplate } from "@/server/admin/data/set-templates";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { docIdSchema, setTemplateActiveBody, setTemplateBody } from "@/server/admin/schemas";

type Context = { params: Promise<{ templateId: string }> };

async function idOf(context: Context): Promise<string> {
  return docIdSchema.parse((await context.params).templateId);
}

/** Full edit. */
export async function PUT(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const id = await idOf(context);
    const body = await parseJsonBody(request, setTemplateBody);
    return jsonOk({ template: await updateSetTemplate({ session, request }, id, body) });
  });
}

/** Show or hide the list in the app and on the website. */
export async function PATCH(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const id = await idOf(context);
    const body = await parseJsonBody(request, setTemplateActiveBody);
    return jsonOk({ template: await updateSetTemplate({ session, request }, id, { active: body.active }) });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    await deleteSetTemplate({ session, request }, await idOf(context));
    return jsonOk({ ok: true });
  });
}
