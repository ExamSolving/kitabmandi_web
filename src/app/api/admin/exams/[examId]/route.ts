import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { deleteExam, updateExam } from "@/server/admin/data/exams";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { docIdSchema, examActiveBody, examBody } from "@/server/admin/schemas";

type Context = { params: Promise<{ examId: string }> };

async function examIdOf(context: Context): Promise<string> {
  return docIdSchema.parse((await context.params).examId);
}

/** Full edit. */
export async function PUT(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const examId = await examIdOf(context);
    const body = await parseJsonBody(request, examBody);
    return jsonOk({ exam: await updateExam({ session, request }, examId, body) });
  });
}

/** Show or hide the exam in the app and on the website. */
export async function PATCH(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const examId = await examIdOf(context);
    const body = await parseJsonBody(request, examActiveBody);
    return jsonOk({ exam: await updateExam({ session, request }, examId, { active: body.active }) });
  });
}

export async function DELETE(request: NextRequest, context: Context) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    await deleteExam({ session, request }, await examIdOf(context));
    return jsonOk({ ok: true });
  });
}
