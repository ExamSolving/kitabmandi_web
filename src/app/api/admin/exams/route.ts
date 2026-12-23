import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { createExam, listExams } from "@/server/admin/data/exams";
import { handleApi, jsonOk, parseJsonBody } from "@/server/admin/http";
import { examBody } from "@/server/admin/schemas";

/** The exam calendar, with how many students follow each exam. */
export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "content:read");
    return jsonOk(await listExams());
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    const body = await parseJsonBody(request, examBody);
    return jsonOk({ exam: await createExam({ session, request }, body) });
  });
}
