import "server-only";

import { FieldPath, FieldValue, type Query, type QueryDocumentSnapshot } from "firebase-admin/firestore";
import type { Message } from "firebase-admin/messaging";

import { adminDb, adminMessaging } from "@/lib/firebase/admin";

import { SUBCOLLECTIONS, col } from "./firestore";

/**
 * Notifications in exactly the shape the app and its Cloud Functions use:
 *
 * - in-app: `users/{uid}/notifications/{id}` { title, body, type, isRead, createdAt, payload }
 * - push:   FCM to `users/{uid}.fcmToken` on Android channel `kitabmandi_high`, with
 *           data.notif_saved = "true" so the app does not write a duplicate in-app entry.
 *
 * type "system" opens the Notifications screen when tapped; type "listing" with
 * payload.listing_id opens that listing.
 */

export interface NotificationContent {
  title: string;
  body: string;
  type: "system" | "listing";
  /** String values only (FCM data payload). */
  payload?: Record<string, string>;
}

const UNREGISTERED = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

function pushMessage(token: string, content: NotificationContent): Message {
  return {
    token,
    notification: { title: content.title, body: content.body },
    data: { type: content.type, ...(content.payload ?? {}), notif_saved: "true" },
    android: { priority: "high", notification: { channelId: "kitabmandi_high", sound: "default" } },
    apns: { payload: { aps: { sound: "default", badge: 1 } } },
  };
}

function inAppDoc(content: NotificationContent) {
  return {
    title: content.title,
    body: content.body,
    type: content.type,
    isRead: false,
    createdAt: FieldValue.serverTimestamp(),
    payload: { type: content.type, ...(content.payload ?? {}) },
  };
}

/** Sends one user an in-app notification and, when they have a push token, a push. */
export async function notifyUser(
  uid: string,
  content: NotificationContent,
): Promise<{ inApp: boolean; pushSent: boolean }> {
  const userRef = col("users").doc(uid);
  const snap = await userRef.get();
  if (!snap.exists) return { inApp: false, pushSent: false };

  await userRef.collection(SUBCOLLECTIONS.notifications).add(inAppDoc(content));

  const token = snap.get("fcmToken");
  if (typeof token !== "string" || !token) return { inApp: true, pushSent: false };
  try {
    await adminMessaging().send(pushMessage(token, content));
    return { inApp: true, pushSent: true };
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code && UNREGISTERED.has(code)) {
      await userRef.update({ fcmToken: FieldValue.delete() }).catch(() => undefined);
    } else {
      console.warn("[admin] push to user failed:", code ?? error);
    }
    return { inApp: true, pushSent: false };
  }
}

/**
 * Every user with a push token gets an in-app notification and a push, in pages of 500 — the
 * same audience as the app's new-listing alerts. Unregistered tokens are removed on the way.
 */
export async function notifyAllUsers(
  content: NotificationContent,
): Promise<{ recipients: number; pushSent: number; pushFailed: number }> {
  const db = adminDb();
  const messaging = adminMessaging();
  let recipients = 0;
  let pushSent = 0;
  let pushFailed = 0;
  let last: QueryDocumentSnapshot | undefined;

  for (;;) {
    let query = col("users").where("fcmToken", ">", "").orderBy("fcmToken").select("fcmToken").limit(500);
    if (last) query = query.startAfter(last);
    const snap = await query.get();
    if (snap.empty) break;
    last = snap.docs[snap.docs.length - 1];

    const targets = snap.docs
      .map((doc) => ({ uid: doc.id, token: doc.get("fcmToken") as unknown }))
      .filter((t): t is { uid: string; token: string } => typeof t.token === "string" && t.token.length > 0);

    const batch = db.batch();
    for (const target of targets) {
      batch.set(col("users").doc(target.uid).collection(SUBCOLLECTIONS.notifications).doc(), inAppDoc(content));
    }
    await batch.commit();
    recipients += targets.length;

    const result = await messaging.sendEach(targets.map((t) => pushMessage(t.token, content)));
    pushSent += result.successCount;
    pushFailed += result.failureCount;

    const stale = db.batch();
    let staleCount = 0;
    result.responses.forEach((response, index) => {
      const code = response.error?.code;
      const target = targets[index];
      if (!response.success && code && UNREGISTERED.has(code) && target) {
        stale.update(col("users").doc(target.uid), { fcmToken: FieldValue.delete() });
        staleCount++;
      }
    });
    if (staleCount > 0) await stale.commit();

    if (snap.size < 500) break;
  }
  return { recipients, pushSent, pushFailed };
}

/**
 * Every user matched by `query` (e.g. students following one exam) gets an in-app notification;
 * those with a push token also get a push. Pages of 500 by document id, so any equality or
 * array-contains filter works with Firestore's automatic indexes. Unregistered tokens are removed.
 */
export async function notifyMatchingUsers(
  query: Query,
  content: NotificationContent,
): Promise<{ recipients: number; pushSent: number; pushFailed: number }> {
  const db = adminDb();
  const messaging = adminMessaging();
  let recipients = 0;
  let pushSent = 0;
  let pushFailed = 0;
  let last: QueryDocumentSnapshot | undefined;

  for (;;) {
    let page = query.orderBy(FieldPath.documentId()).select("fcmToken").limit(500);
    if (last) page = page.startAfter(last);
    const snap = await page.get();
    if (snap.empty) break;
    last = snap.docs[snap.docs.length - 1];

    const batch = db.batch();
    for (const doc of snap.docs) {
      batch.set(doc.ref.collection(SUBCOLLECTIONS.notifications).doc(), inAppDoc(content));
    }
    await batch.commit();
    recipients += snap.size;

    const targets = snap.docs
      .map((doc) => ({ uid: doc.id, token: doc.get("fcmToken") as unknown }))
      .filter((t): t is { uid: string; token: string } => typeof t.token === "string" && t.token.length > 0);
    if (targets.length > 0) {
      const result = await messaging.sendEach(targets.map((t) => pushMessage(t.token, content)));
      pushSent += result.successCount;
      pushFailed += result.failureCount;

      const stale = db.batch();
      let staleCount = 0;
      result.responses.forEach((response, index) => {
        const code = response.error?.code;
        const target = targets[index];
        if (!response.success && code && UNREGISTERED.has(code) && target) {
          stale.update(col("users").doc(target.uid), { fcmToken: FieldValue.delete() });
          staleCount++;
        }
      });
      if (staleCount > 0) await stale.commit();
    }

    if (snap.size < 500) break;
  }
  return { recipients, pushSent, pushFailed };
}
