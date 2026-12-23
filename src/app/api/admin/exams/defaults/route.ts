import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { addDefaultExams } from "@/server/admin/data/exams";
import { handleApi, jsonOk } from "@/server/admin/http";

/** Adds the built-in exam calendar's missing entries (never overwrites existing ones). */
export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "content:write");
    return jsonOk(await addDefaultExams({ session, request }));
  });
}
