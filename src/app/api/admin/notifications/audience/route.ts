import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { audienceSize } from "@/server/admin/data/notifications";
import { handleApi, jsonOk, parseQuery } from "@/server/admin/http";
import { audienceSizeQuery } from "@/server/admin/schemas";

/** How many students follow an exam, or study a class / course, before sending to them. */
export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "notifications:send");
    return jsonOk(await audienceSize(parseQuery(request, audienceSizeQuery)));
  });
}
