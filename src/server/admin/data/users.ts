import "server-only";

import type { UserRecord } from "firebase-admin/auth";
import { FieldValue, type Query } from "firebase-admin/firestore";

import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminAuthRecord,
  AdminUser,
  AdminUserDetail,
  AuditAction,
  ListingStatus,
  Page,
  UserAdminAction,
} from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { parseAdminRole } from "../auth/roles";
import { invalidateCache } from "../cache";
import { col, getManyByIds, paginate, ticketsCol, tsToMillis } from "../firestore";
import { ApiError } from "../http";
import { deleteFilesByPrefix, deleteFilesByUrl } from "../storage";
import { mapChat, mapListing, mapTicket, mapUser } from "./mappers";

export interface ListUsersParams {
  q?: string;
  status: "all" | "active" | "disabled";
  pageSize: number;
  cursor?: string;
}

const UID_PATTERN = /^[A-Za-z0-9]{20,36}$/;
const SEARCH_LIMIT = 50;

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Users, newest first. Firestore has no full-text search, so `q` is: an exact uid, a phone
 * number (last 10 digits, exact), an email prefix, or a name prefix (as typed and capitalised).
 */
export async function listUsers(params: ListUsersParams): Promise<Page<AdminUser>> {
  const q = params.q?.trim() ?? "";

  if (q) {
    const found = new Map<string, AdminUser>();
    const digits = q.replace(/\D/g, "");
    if (UID_PATTERN.test(q)) {
      const snap = await col("users").doc(q).get();
      if (snap.exists) found.set(snap.id, mapUser(snap));
    }
    if (digits.length >= 10 && digits.length <= 13 && /^[+\d\s-]+$/.test(q)) {
      const snap = await col("users").where("phone", "==", digits.slice(-10)).limit(SEARCH_LIMIT).get();
      for (const doc of snap.docs) found.set(doc.id, mapUser(doc));
    } else if (q.includes("@")) {
      const needle = q.toLowerCase();
      const snap = await col("users")
        .where("email", ">=", needle)
        .where("email", "<=", `${needle}`)
        .limit(SEARCH_LIMIT)
        .get();
      for (const doc of snap.docs) found.set(doc.id, mapUser(doc));
    } else {
      const needles = [...new Set([q, capitalise(q)])];
      const snaps = await Promise.all(
        needles.map((needle) =>
          col("users").where("name", ">=", needle).where("name", "<=", `${needle}`).limit(SEARCH_LIMIT).get(),
        ),
      );
      for (const snap of snaps) for (const doc of snap.docs) found.set(doc.id, mapUser(doc));
    }
    let items = [...found.values()];
    if (params.status !== "all") items = items.filter((u) => u.adminDisabled === (params.status === "disabled"));
    return { items: items.slice(0, SEARCH_LIMIT), nextCursor: null, pageSize: params.pageSize };
  }

  if (params.status === "disabled") {
    // Few users are ever disabled: no composite index, sorted here.
    const snap = await col("users").where("adminDisabled", "==", true).limit(200).get();
    const items = snap.docs.map(mapUser).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return { items, nextCursor: null, pageSize: params.pageSize };
  }

  const page = await paginate(
    col("users") as Query,
    {
      orderField: "createdAt",
      direction: "desc",
      pageSize: params.pageSize,
      cursor: params.cursor,
      orderValueOf: (doc) => doc.get("createdAt"),
    },
    mapUser,
  );
  return params.status === "active" ? { ...page, items: page.items.filter((u) => !u.adminDisabled) } : page;
}

function mapAuthRecord(user: UserRecord): AdminAuthRecord {
  return {
    uid: user.uid,
    email: user.email ?? null,
    emailVerified: user.emailVerified,
    disabled: user.disabled,
    providers: user.providerData.map((p) => p.providerId),
    creationTime: user.metadata.creationTime ? new Date(user.metadata.creationTime).toISOString() : null,
    lastSignInTime: user.metadata.lastSignInTime ? new Date(user.metadata.lastSignInTime).toISOString() : null,
    role: parseAdminRole(user.customClaims),
  };
}

async function getAuthRecord(uid: string): Promise<AdminAuthRecord | null> {
  try {
    return mapAuthRecord(await adminAuth().getUser(uid));
  } catch {
    return null;
  }
}

/** Everything on a user page, fetched in parallel. */
export async function getUserDetail(uid: string): Promise<AdminUserDetail | null> {
  const userSnap = await col("users").doc(uid).get();
  if (!userSnap.exists) return null;

  const [auth, listingsSnap, chatsSnap, ticketsSnap] = await Promise.all([
    getAuthRecord(uid),
    col("listings").where("seller.uid", "==", uid).limit(200).get(),
    col("chats").where("participants", "array-contains", uid).limit(100).get(),
    ticketsCol().where("userId", "==", uid).limit(50).get(),
  ]);

  const listings = listingsSnap.docs
    .map(mapListing)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  const listingCounts: Record<ListingStatus, number> = { active: 0, sold: 0, removed: 0, deleted: 0 };
  for (const listing of listings) listingCounts[listing.status]++;

  const others = chatsSnap.docs.flatMap((doc) => [doc.get("buyerId"), doc.get("sellerId")]).filter(Boolean);
  const people = await getManyByIds(col("users"), others as string[]);
  const chats = chatsSnap.docs
    .map((doc) => mapChat(doc, people))
    .sort((a, b) => (b.lastMessageTime ?? "").localeCompare(a.lastMessageTime ?? ""));

  const tickets = ticketsSnap.docs
    .map(mapTicket)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));

  return { user: mapUser(userSnap), auth, listingCounts, listings, chats, tickets };
}

/** Refuses actions on staff accounts and on the acting admin's own account. */
async function assertActionableTarget(ctx: AuditContext, uid: string): Promise<void> {
  if (uid === ctx.session.uid) throw new ApiError("CONFLICT", "You cannot do this to your own account.");
  const auth = await getAuthRecord(uid);
  if (auth?.role) throw new ApiError("CONFLICT", "Staff accounts are managed with scripts/set-admin-claim.mjs, not here.");
}

/** Marker on listings hidden because their seller was disabled, so enabling restores exactly those. */
const AUTO_REMOVED = "seller_disabled";

async function setSellerListingsHidden(uid: string, hidden: boolean, ctx: AuditContext): Promise<number> {
  const snap = await col("listings").where("seller.uid", "==", uid).limit(500).get();
  const batch = adminDb().batch();
  let changed = 0;
  for (const doc of snap.docs) {
    const status = doc.get("status") as string | undefined;
    const auto = doc.get("moderation.auto") as string | undefined;
    if (hidden && (status === undefined || status === "active")) {
      batch.update(doc.ref, {
        status: "removed",
        isFeatured: false,
        moderation: {
          auto: AUTO_REMOVED,
          reason: "Seller account disabled",
          previousStatus: "active",
          byUid: ctx.session.uid,
          byEmail: ctx.session.email,
          at: FieldValue.serverTimestamp(),
        },
      });
      changed++;
    } else if (!hidden && status === "removed" && auto === AUTO_REMOVED) {
      batch.update(doc.ref, { status: "active", moderation: FieldValue.delete() });
      changed++;
    }
  }
  if (changed > 0) await batch.commit();
  return changed;
}

export async function applyUserAction(
  ctx: AuditContext,
  uid: string,
  action: UserAdminAction,
  reason: string | null,
): Promise<AdminUser> {
  const ref = col("users").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "User not found.");
  const auth = adminAuth();
  let auditAction: AuditAction;
  const metadata: Record<string, unknown> = { reason };

  switch (action) {
    case "disable": {
      await assertActionableTarget(ctx, uid);
      await auth.updateUser(uid, { disabled: true }).catch((error: { code?: string }) => {
        if (error.code !== "auth/user-not-found") throw error;
      });
      await auth.revokeRefreshTokens(uid).catch(() => undefined);
      await ref.update({
        adminDisabled: true,
        // No more pushes to a disabled account.
        fcmToken: FieldValue.delete(),
        moderation: {
          status: "disabled",
          reason,
          byUid: ctx.session.uid,
          byEmail: ctx.session.email,
          at: FieldValue.serverTimestamp(),
        },
      });
      metadata.listingsHidden = await setSellerListingsHidden(uid, true, ctx);
      auditAction = "USER_DISABLED";
      break;
    }
    case "enable": {
      await assertActionableTarget(ctx, uid);
      await auth.updateUser(uid, { disabled: false }).catch((error: { code?: string }) => {
        if (error.code !== "auth/user-not-found") throw error;
      });
      await ref.update({ adminDisabled: false, moderation: FieldValue.delete() });
      metadata.listingsRestored = await setSellerListingsHidden(uid, false, ctx);
      auditAction = "USER_ENABLED";
      break;
    }
    case "revoke_sessions": {
      await assertActionableTarget(ctx, uid);
      await auth.revokeRefreshTokens(uid);
      auditAction = "USER_SESSIONS_REVOKED";
      break;
    }
    case "reset_cooldown": {
      metadata.previousLastListingAt = tsToMillis(snap.get("lastListingAt"));
      await ref.update({ lastListingAt: FieldValue.delete() });
      auditAction = "USER_COOLDOWN_RESET";
      break;
    }
  }

  await writeAuditLog(ctx, { action: auditAction, targetType: "user", targetId: uid, metadata });
  invalidateCache("stats");
  return mapUser(await ref.get());
}

/**
 * Permanently deletes a user and their data: listings (+ photos), every chat they are in
 * (+ messages and chat photos), their support tickets, their profile with all subcollections
 * (wishlist, notifications…), their avatar, and finally the Firebase Auth account.
 */
export async function deleteUserCompletely(ctx: AuditContext, uid: string, reason: string | null) {
  await assertActionableTarget(ctx, uid);
  const db = adminDb();
  const userRef = col("users").doc(uid);
  const userSnap = await userRef.get();
  const authRecord = await getAuthRecord(uid);
  if (!userSnap.exists && !authRecord) throw new ApiError("NOT_FOUND", "User not found.");

  const [listingsSnap, chatsSnap, ticketsSnap] = await Promise.all([
    col("listings").where("seller.uid", "==", uid).get(),
    col("chats").where("participants", "array-contains", uid).get(),
    ticketsCol().where("userId", "==", uid).get(),
  ]);

  const photos = listingsSnap.docs.flatMap((doc) => mapListing(doc).images);
  await deleteFilesByUrl(photos);

  for (const chat of chatsSnap.docs) {
    await deleteFilesByPrefix(`chats/${chat.id}/`);
    await db.recursiveDelete(chat.ref);
  }
  // Chats about this user's listings where the buyer started the chat are covered above
  // (the seller is always a participant).
  for (const listing of listingsSnap.docs) await listing.ref.delete();
  for (const ticket of ticketsSnap.docs) await ticket.ref.delete();

  await db.recursiveDelete(userRef);
  await deleteFilesByPrefix(`users/${uid}/`);
  await deleteFilesByPrefix(`avatars/${uid}/`);
  if (authRecord) {
    await adminAuth()
      .deleteUser(uid)
      .catch((error: { code?: string }) => {
        if (error.code !== "auth/user-not-found") throw error;
      });
  }

  const counts = {
    listings: listingsSnap.size,
    photos: photos.length,
    chats: chatsSnap.size,
    tickets: ticketsSnap.size,
  };
  await writeAuditLog(ctx, {
    action: "USER_DELETED",
    targetType: "user",
    targetId: uid,
    metadata: { reason, email: authRecord?.email ?? userSnap.get("email") ?? null, ...counts },
  });
  invalidateCache("stats");
  return counts;
}
