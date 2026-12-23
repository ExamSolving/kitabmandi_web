import "server-only";

import { FieldValue, type Query } from "firebase-admin/firestore";

import { adminAuth } from "@/lib/firebase/admin";
import { resolveStudyCategory, studyCategoryLabel } from "@/lib/study";
import type { AudienceSize, BroadcastAudience, BroadcastRecord, Page } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { col, countQuery, paginate } from "../firestore";
import { ApiError } from "../http";
import { notifyAllUsers, notifyMatchingUsers, notifyUser, type NotificationContent } from "../messaging";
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

interface SegmentInput {
  examId?: string;
  subId?: string;
  childId?: string;
}

/**
 * Students following an exam (study.examIds), or whose class / course / exam is a category
 * (study.focus). Single-field filters only, so Firestore's automatic indexes cover them.
 */
async function resolveSegment(input: SegmentInput): Promise<{ query: Query; label: string; key: string }> {
  if (input.examId) {
    const exam = await col("exams").doc(input.examId).get();
    if (!exam.exists) throw new ApiError("NOT_FOUND", "Exam not found.");
    return {
      query: col("users").where("study.examIds", "array-contains", exam.id),
      label: `Following ${String(exam.get("name") ?? exam.id)}`,
      key: exam.id,
    };
  }
  const category = resolveStudyCategory(input.subId ?? "", input.childId ?? "");
  if (!category) throw new ApiError("VALIDATION_ERROR", "Pick a class, course or exam that exists in the app.");
  return {
    query: category.childId
      ? col("users").where("study.focus.childId", "==", category.childId)
      : col("users").where("study.focus.subId", "==", category.subId),
    label: `Studying ${studyCategoryLabel(category)}`,
    key: category.childId || category.subId,
  };
}

/** Audience size before sending. Push reach is counted exactly for audiences up to 2,000. */
export async function audienceSize(input: SegmentInput): Promise<AudienceSize> {
  const { query } = await resolveSegment(input);
  const students = await countQuery(query);
  let reachable: number | null = null;
  if (students <= 2000) {
    const snap = await query.select("fcmToken").get();
    reachable = snap.docs.filter((doc) => {
      const token = doc.get("fcmToken");
      return typeof token === "string" && token.length > 0;
    }).length;
  }
  return { students, reachable };
}

export async function sendNotification(
  ctx: AuditContext,
  input: {
    audience: BroadcastAudience;
    target?: string;
    examId?: string;
    subId?: string;
    childId?: string;
    title: string;
    body: string;
    listingId?: string;
  },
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
  let segmentKey: string | null = null;

  if (input.audience === "user") {
    const target = await resolveTarget(input.target ?? "");
    targetUid = target.uid;
    targetLabel = target.label;
    const result = await notifyUser(target.uid, content);
    recipients = result.inApp ? 1 : 0;
    pushSent = result.pushSent ? 1 : 0;
    pushFailed = result.inApp && !result.pushSent ? 1 : 0;
  } else if (input.audience === "exam" || input.audience === "segment") {
    const segment = await resolveSegment(
      input.audience === "exam" ? { examId: input.examId } : { subId: input.subId, childId: input.childId },
    );
    targetLabel = segment.label;
    segmentKey = segment.key;
    ({ recipients, pushSent, pushFailed } = await notifyMatchingUsers(segment.query, content));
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
    segmentKey,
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
    targetType: input.audience === "user" ? "user" : "broadcast",
    targetId: targetUid ?? ref.id,
    metadata: {
      title: input.title,
      audience: input.audience,
      segment: targetLabel,
      recipients,
      pushSent,
      pushFailed,
      listingId: input.listingId ?? null,
    },
  });
  return mapBroadcast(await ref.get());
}
