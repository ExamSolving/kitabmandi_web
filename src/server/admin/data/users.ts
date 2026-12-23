import "server-only";

import type { UserRecord } from "firebase-admin/auth";
import { FieldValue, Timestamp, type Query } from "firebase-admin/firestore";

import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminAuthRecord,
  AdminUser,
  AdminUserDetail,
  AuditAction,
  ListingStatus,
  Page,
  UserActivityFilter,
  UserActivitySummary,
  UserAdminAction,
  UserPresence,
  UserSort,
  UsersPresenceResponse,
} from "@/types/admin";
import { ACTIVE_NOW_WINDOW_MS, isActiveNow } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { parseAdminRole } from "../auth/roles";
import { cached, invalidateCache } from "../cache";
import { col, countQuery, DAY_MS, getManyByIds, paginate, ticketsCol, tsToIso, tsToMillis } from "../firestore";
import { ApiError } from "../http";
import { deleteFilesByPrefix, deleteFilesByUrl } from "../storage";
import { mapChat, mapExam, mapListing, mapTicket, mapUser } from "./mappers";
import { listUserRequests } from "./requests";

export interface ListUsersParams {
  q?: string;
  status: "all" | "active" | "disabled";
  sort: UserSort;
  activity: UserActivityFilter;
  pageSize: number;
  cursor?: string;
}

const UID_PATTERN = /^[A-Za-z0-9]{20,36}$/;
const SEARCH_LIMIT = 50;
/** More people than this "active now" at once is shown as this many (one cheap query). */
const ACTIVE_NOW_LIMIT = 500;
const ACTIVE_SINCE_MS: Record<"24h" | "7d" | "30d", number> = { "24h": DAY_MS, "7d": 7 * DAY_MS, "30d": 30 * DAY_MS };
const INACTIVE_AFTER_MS = 30 * DAY_MS;

/** Firestore order for each sort. Every one is a single-field order: no composite index needed. */
const USER_ORDER: Record<UserSort, { field: string; direction: "asc" | "desc" }> = {
  newest: { field: "createdAt", direction: "desc" },
  recent: { field: "lastSeen", direction: "desc" },
  oldest: { field: "createdAt", direction: "asc" },
  name: { field: "name", direction: "asc" },
};

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function isoMillis(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
}

function matchesActivity(user: AdminUser, activity: UserActivityFilter, nowMs: number): boolean {
  if (activity === "any") return true;
  if (activity === "now") return isActiveNow(user, nowMs);
  const seen = isoMillis(user.lastSeen);
  if (seen === null) return false;
  if (activity === "inactive30") return nowMs - seen > INACTIVE_AFTER_MS;
  return nowMs - seen <= ACTIVE_SINCE_MS[activity];
}

/** In-memory order for short lists (search results, disabled accounts); missing dates go last. */
function compareUsers(sort: UserSort): (a: AdminUser, b: AdminUser) => number {
  switch (sort) {
    case "recent":
      return (a, b) => (isoMillis(b.lastSeen) ?? 0) - (isoMillis(a.lastSeen) ?? 0);
    case "oldest":
      return (a, b) =>
        (isoMillis(a.createdAt) ?? Number.MAX_SAFE_INTEGER) - (isoMillis(b.createdAt) ?? Number.MAX_SAFE_INTEGER);
    case "name":
      return (a, b) => a.name.localeCompare(b.name, "en-IN", { sensitivity: "base" });
    default:
      return (a, b) => (isoMillis(b.createdAt) ?? 0) - (isoMillis(a.createdAt) ?? 0);
  }
}

/**
 * Users list. Sorts: newest / oldest (sign-up date), recently active (`lastSeen`), name A–Z.
 * Activity filters (active now, last 24 h / 7 d / 30 d, inactive 30+ days) are ranges on
 * `lastSeen`, so they always list the most recently active first: a range on one field and an
 * order on another would need a composite index for every combination.
 *
 * Firestore has no full-text search, so `q` is: an exact uid, a phone number (last 10 digits,
 * exact), an email prefix, or a name prefix (as typed and capitalised).
 */
export async function listUsers(params: ListUsersParams): Promise<Page<AdminUser>> {
  const q = params.q?.trim() ?? "";
  const nowMs = Date.now();
  const sort: UserSort = params.activity === "any" ? params.sort : "recent";
  const keepStatus = (u: AdminUser) => params.status === "all" || u.adminDisabled === (params.status === "disabled");
  const keepActivity = (u: AdminUser) => matchesActivity(u, params.activity, nowMs);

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
        .where("email", "<=", `${needle}\uf8ff`)
        .limit(SEARCH_LIMIT)
        .get();
      for (const doc of snap.docs) found.set(doc.id, mapUser(doc));
    } else {
      const needles = [...new Set([q, capitalise(q)])];
      const snaps = await Promise.all(
        needles.map((needle) =>
          col("users").where("name", ">=", needle).where("name", "<=", `${needle}\uf8ff`).limit(SEARCH_LIMIT).get(),
        ),
      );
      for (const snap of snaps) for (const doc of snap.docs) found.set(doc.id, mapUser(doc));
    }
    const items = [...found.values()].filter(keepStatus).filter(keepActivity).sort(compareUsers(sort));
    return { items: items.slice(0, SEARCH_LIMIT), nextCursor: null, pageSize: params.pageSize };
  }

  if (params.status === "disabled") {
    // Few users are ever disabled: no composite index, filtered and sorted here.
    const snap = await col("users").where("adminDisabled", "==", true).limit(200).get();
    const items = snap.docs.map(mapUser).filter(keepActivity).sort(compareUsers(sort));
    return { items, nextCursor: null, pageSize: params.pageSize };
  }

  if (params.activity === "now") {
    // Everyone who pinged in the last few minutes; the exact rule (app still open) applied here.
    const snap = await col("users")
      .where("lastSeen", ">=", Timestamp.fromMillis(nowMs - ACTIVE_NOW_WINDOW_MS))
      .orderBy("lastSeen", "desc")
      .limit(ACTIVE_NOW_LIMIT)
      .get();
    const items = snap.docs.map(mapUser).filter(keepActivity).filter(keepStatus);
    return { items, nextCursor: null, pageSize: params.pageSize };
  }

  let base: Query = col("users");
  if (params.activity === "inactive30") {
    base = base.where("lastSeen", "<", Timestamp.fromMillis(nowMs - INACTIVE_AFTER_MS));
  } else if (params.activity !== "any") {
    base = base.where("lastSeen", ">=", Timestamp.fromMillis(nowMs - ACTIVE_SINCE_MS[params.activity]));
  }
  const order = USER_ORDER[sort];
  const page = await paginate(
    base,
    {
      orderField: order.field,
      direction: order.direction,
      pageSize: params.pageSize,
      cursor: params.cursor,
      orderValueOf: (doc) => doc.get(order.field),
    },
    mapUser,
  );
  return params.status === "active" ? { ...page, items: page.items.filter((u) => !u.adminDisabled) } : page;
}

function presenceOf(data: Record<string, unknown>): UserPresence {
  return {
    lastSeen: tsToIso(data.lastSeen),
    appOpen: typeof data.appOpen === "boolean" ? data.appOpen : null,
    isOnline: data.isOnline === true,
  };
}

async function computeActivitySummary(): Promise<UserActivitySummary> {
  const nowMs = Date.now();
  const since = (ms: number) => col("users").where("lastSeen", ">=", Timestamp.fromMillis(nowMs - ms));
  const [recent, last24h, last7d] = await Promise.all([
    since(ACTIVE_NOW_WINDOW_MS).select("lastSeen", "appOpen", "isOnline").limit(ACTIVE_NOW_LIMIT).get(),
    countQuery(since(DAY_MS)),
    countQuery(since(7 * DAY_MS)),
  ]);
  const activeNow = recent.docs.filter((doc) => isActiveNow(presenceOf(doc.data()), nowMs)).length;
  return { activeNow, last24h, last7d };
}

/**
 * Live activity for the rows on screen (one batched read) plus the headline counts (cached for
 * 20 s, so many open tabs cost the same as one). The Users pages poll this every 30 s.
 */
export async function getUsersPresence(uids: string[]): Promise<UsersPresenceResponse> {
  const [docs, summary] = await Promise.all([
    getManyByIds(col("users"), uids),
    cached("users:activity-summary", 20_000, computeActivitySummary),
  ]);
  const users: Record<string, UserPresence> = {};
  for (const [uid, snap] of docs) {
    if (snap.exists) users[uid] = presenceOf(snap.data() ?? {});
  }
  return { now: new Date().toISOString(), users, summary };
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

  const [auth, listingsSnap, chatsSnap, ticketsSnap, requests] = await Promise.all([
    getAuthRecord(uid),
    col("listings").where("seller.uid", "==", uid).limit(200).get(),
    col("chats").where("participants", "array-contains", uid).limit(100).get(),
    ticketsCol().where("userId", "==", uid).limit(50).get(),
    listUserRequests(uid),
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

  // "My Class / My Exam": the exams they count down to, by name.
  const user = mapUser(userSnap);
  const examIds = user.study?.examIds ?? [];
  const examDocs = await getManyByIds(col("exams"), examIds);
  const studyExams = examIds.flatMap((id) => {
    const snap = examDocs.get(id);
    if (!snap) return [];
    const exam = mapExam(snap);
    return [{ id: exam.id, name: exam.name, date: exam.date, endDate: exam.endDate, tentative: exam.tentative }];
  });

  return { user, auth, listingCounts, listings, chats, tickets, requests, studyExams };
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
