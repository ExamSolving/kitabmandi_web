import type { NextRequest } from "next/server";

import { requireAdminApi } from "@/server/admin/auth/api-guard";
import { listBroadcasts, sendNotification } from "@/server/admin/data/notifications";
import { handleApi, jsonOk, parseJsonBody, parseQuery } from "@/server/admin/http";
import { listBroadcastsQuery, sendNotificationBody } from "@/server/admin/schemas";

// A broadcast to every user sends pushes in pages of 500.
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireAdminApi(request, "notifications:send");
    return jsonOk(await listBroadcasts(parseQuery(request, listBroadcastsQuery)));
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const session = await requireAdminApi(request, "notifications:send");
    const body = await parseJsonBody(request, sendNotificationBody);
    return jsonOk({ broadcast: await sendNotification({ session, request }, body) });
  });
}
