import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { adminAuth } from "@/lib/firebase/admin";
import type { BroadcastRecord, Page } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { col, paginate } from "../firestore";
import { ApiError } from "../http";
import { notifyAllUsers, notifyUser, type NotificationContent } from "../messaging";
import { mapBroadcast } from "./mappers";

export async function listBroadcasts(params: { pageSize: number; cursor?: string }): Promise<Page<BroadcastRecord>> {
  return paginate(
    col("adminBroadcasts"),
    {
      orderField: "createdAt",
      direction: "desc",
      pageSize: params.pageSize,
      cursor: params.cursor,
      orderValueOf: (doc) => doc.get("createdAt"),
    },
    mapBroadcast,
  );
}

/** Resolves "uid or email" to a uid that has a KitabMandi profile. */
async function resolveTarget(target: string): Promise<{ uid: string; label: string }> {
  const value = target.trim();
  if (value.includes("@")) {
    try {
      const user = await adminAuth().getUserByEmail(value.toLowerCase());
      return { uid: user.uid, label: user.email ?? value };
    } catch {
      throw new ApiError("NOT_FOUND", "No account uses this email.");
    }
  }
  const snap = await col("users").doc(value).get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "No user with this uid.");
  return { uid: snap.id, label: (snap.get("email") as string | undefined) ?? (snap.get("name") as string | undefined) ?? snap.id };
}

export async function sendNotification(
  ctx: AuditContext,
  input: { audience: "all" | "user"; target?: string; title: string; body: string; listingId?: string },
): Promise<BroadcastRecord> {
  let payload: Record<string, string> | undefined;
  let type: NotificationContent["type"] = "system";
  if (input.listingId) {
    const listing = await col("listings").doc(input.listingId).get();
    if (!listing.exists) throw new ApiError("NOT_FOUND", "Listing not found.");
    const images = listing.get("images");
    type = "listing";
    payload = {
      listing_id: listing.id,
      listing_title: String(listing.get("title") ?? ""),
      listing_image: Array.isArray(images) && typeof images[0] === "string" ? images[0] : "",
    };
  }
  const content: NotificationContent = { title: input.title, body: input.body, type, payload };

  let recipients = 0;
  let pushSent = 0;
  let pushFailed = 0;
  let targetUid: string | null = null;
  let targetLabel: string | null = null;

  if (input.audience === "user") {
    const target = await resolveTarget(input.target ?? "");
    targetUid = target.uid;
    targetLabel = target.label;
    const result = await notifyUser(target.uid, content);
    recipients = result.inApp ? 1 : 0;
    pushSent = result.pushSent ? 1 : 0;
    pushFailed = result.inApp && !result.pushSent ? 1 : 0;
  } else {
    ({ recipients, pushSent, pushFailed } = await notifyAllUsers(content));
  }

  const ref = col("adminBroadcasts").doc();
  await ref.set({
    title: input.title,
    body: input.body,
    audience: input.audience,
    targetUid,
    targetLabel,
    listingId: input.listingId ?? null,
    recipients,
    pushSent,
    pushFailed,
    createdAt: FieldValue.serverTimestamp(),
    createdByUid: ctx.session.uid,
    createdByEmail: ctx.session.email,
  });
  await writeAuditLog(ctx, {
    action: "NOTIFICATION_SENT",
    targetType: input.audience === "all" ? "broadcast" : "user",
    targetId: targetUid ?? ref.id,
    metadata: { title: input.title, recipients, pushSent, pushFailed, listingId: input.listingId ?? null },
  });
  return mapBroadcast(await ref.get());
}
