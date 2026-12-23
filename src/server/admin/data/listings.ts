import "server-only";

import { FieldValue, type Query } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import type {
  AdminListing,
  AdminListingDetail,
  AuditAction,
  ListingAdminAction,
  Page,
} from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { invalidateCache } from "../cache";
import { col, getManyByIds, paginate } from "../firestore";
import { ApiError } from "../http";
import { notifyUser } from "../messaging";
import { deleteFilesByPrefix, deleteFilesByUrl } from "../storage";
import { listingStatusOf, mapChat, mapListing, mapUser } from "./mappers";

export interface ListListingsParams {
  q?: string;
  status: "all" | "active" | "sold" | "removed" | "deleted";
  category?: string;
  featured: boolean;
  /** Complete sets only. */
  sets?: boolean;
  pageSize: number;
  cursor?: string;
}

const ID_PATTERN = /^[A-Za-z0-9]{15,40}$/;
const SEARCH_LIMIT = 50;

function byNewest(a: AdminListing, b: AdminListing): number {
  return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
}

/**
 * Listings, newest first, filtered by status, main category and featured. `q` is a listing id,
 * a seller uid, or a title prefix (as typed and capitalised — Firestore has no full-text search).
 * Filtered views need composite indexes; a missing one is reported with its one-click link.
 */
export async function listListings(params: ListListingsParams): Promise<Page<AdminListing>> {
  const q = params.q?.trim() ?? "";

  if (q) {
    const found = new Map<string, AdminListing>();
    if (ID_PATTERN.test(q)) {
      const [byId, bySeller] = await Promise.all([
        col("listings").doc(q).get(),
        col("listings").where("seller.uid", "==", q).limit(100).get(),
      ]);
      if (byId.exists) found.set(byId.id, mapListing(byId));
      for (const doc of bySeller.docs) found.set(doc.id, mapListing(doc));
    }
    const needles = [...new Set([q, q.charAt(0).toUpperCase() + q.slice(1)])];
    const snaps = await Promise.all(
      needles.map((needle) =>
        col("listings").where("title", ">=", needle).where("title", "<=", `${needle}`).limit(SEARCH_LIMIT).get(),
      ),
    );
    for (const snap of snaps) for (const doc of snap.docs) found.set(doc.id, mapListing(doc));
    let items = [...found.values()].sort(byNewest);
    if (params.status !== "all") items = items.filter((l) => l.status === params.status);
    if (params.category) items = items.filter((l) => l.category.main === params.category);
    if (params.featured) items = items.filter((l) => l.isFeatured);
    if (params.sets) items = items.filter((l) => l.set !== null);
    return { items: items.slice(0, SEARCH_LIMIT), nextCursor: null, pageSize: params.pageSize };
  }

  if (params.sets) {
    // Complete sets: one equality filter (no composite index), the rest in memory.
    const snap = await col("listings").where("isSet", "==", true).limit(500).get();
    let items = snap.docs.map(mapListing).sort(byNewest);
    if (params.status !== "all") items = items.filter((l) => l.status === params.status);
    if (params.category) items = items.filter((l) => l.category.main === params.category);
    if (params.featured) items = items.filter((l) => l.isFeatured);
    return { items: items.slice(0, 200), nextCursor: null, pageSize: params.pageSize };
  }

  let query: Query = col("listings");
  if (params.status !== "all") query = query.where("status", "==", params.status);
  if (params.category) query = query.where("category.main", "==", params.category);
  if (params.featured) query = query.where("isFeatured", "==", true);

  return paginate(
    query,
    {
      orderField: "createdAt",
      direction: "desc",
      pageSize: params.pageSize,
      cursor: params.cursor,
      orderValueOf: (doc) => doc.get("createdAt"),
    },
    mapListing,
  );
}

export async function getListingDetail(id: string): Promise<AdminListingDetail | null> {
  const snap = await col("listings").doc(id).get();
  if (!snap.exists) return null;
  const listing = mapListing(snap);

  const [sellerSnap, chatsSnap] = await Promise.all([
    listing.seller.uid ? col("users").doc(listing.seller.uid).get() : Promise.resolve(null),
    col("chats").where("listingId", "==", id).limit(100).get(),
  ]);
  const people = await getManyByIds(
    col("users"),
    chatsSnap.docs.flatMap((doc) => [doc.get("buyerId"), doc.get("sellerId")]).filter(Boolean) as string[],
  );
  const chats = chatsSnap.docs
    .map((doc) => mapChat(doc, people))
    .sort((a, b) => (b.lastMessageTime ?? "").localeCompare(a.lastMessageTime ?? ""));

  return { listing, seller: sellerSnap?.exists ? mapUser(sellerSnap) : null, chats };
}

type ListingAction =
  | { action: Exclude<ListingAdminAction, "remove">; reason?: string }
  | { action: "remove"; reason: string; notifySeller: boolean }
  | {
      action: "edit";
      changes: { title?: string; description?: string; price?: number; condition?: string };
      reason?: string;
    };

export async function applyListingAction(ctx: AuditContext, id: string, input: ListingAction): Promise<AdminListing> {
  const ref = col("listings").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Listing not found.");
  const before = mapListing(snap);
  const status = listingStatusOf(snap.data() ?? {});
  const metadata: Record<string, unknown> = { title: before.title, sellerUid: before.seller.uid };
  let auditAction: AuditAction;

  switch (input.action) {
    case "feature": {
      if (status !== "active") throw new ApiError("CONFLICT", "Only active listings can be featured.");
      await ref.update({ isFeatured: true, featuredAt: FieldValue.serverTimestamp() });
      auditAction = "LISTING_FEATURED";
      break;
    }
    case "unfeature": {
      await ref.update({ isFeatured: false });
      auditAction = "LISTING_UNFEATURED";
      break;
    }
    case "remove": {
      if (status === "removed" || status === "deleted") {
        throw new ApiError("CONFLICT", "This listing is already hidden.");
      }
      await ref.update({
        status: "removed",
        isFeatured: false,
        moderation: {
          reason: input.reason,
          previousStatus: status,
          byUid: ctx.session.uid,
          byEmail: ctx.session.email,
          at: FieldValue.serverTimestamp(),
        },
      });
      metadata.reason = input.reason;
      metadata.previousStatus = status;
      if (input.notifySeller && before.seller.uid) {
        const result = await notifyUser(before.seller.uid, {
          title: "Your listing was removed",
          body: `"${before.title}" was removed from KitabMandi: ${input.reason}`,
          type: "system",
        });
        metadata.sellerNotified = result.inApp;
      }
      auditAction = "LISTING_REMOVED";
      break;
    }
    case "restore": {
      if (status !== "removed") throw new ApiError("CONFLICT", "Only removed listings can be restored.");
      const previous = snap.get("moderation.previousStatus");
      const next = previous === "sold" ? "sold" : "active";
      await ref.update({ status: next, moderation: FieldValue.delete() });
      metadata.restoredTo = next;
      auditAction = "LISTING_RESTORED";
      break;
    }
    case "mark_sold": {
      if (status !== "active") throw new ApiError("CONFLICT", "Only active listings can be marked sold.");
      await ref.update({ isSold: true, status: "sold", isFeatured: false, soldAt: FieldValue.serverTimestamp() });
      auditAction = "LISTING_MARKED_SOLD";
      break;
    }
    case "edit": {
      const changes = Object.fromEntries(Object.entries(input.changes).filter(([, v]) => v !== undefined));
      await ref.update({
        ...changes,
        updatedAt: FieldValue.serverTimestamp(),
        adminEditedAt: FieldValue.serverTimestamp(),
        adminEditedBy: ctx.session.email ?? ctx.session.uid,
      });
      // Chats keep a copy of the title and price; keep them in step.
      if (changes.title !== undefined || changes.price !== undefined) {
        const chats = await col("chats").where("listingId", "==", id).get();
        const batch = adminDb().batch();
        for (const chat of chats.docs) {
          batch.update(chat.ref, {
            ...(changes.title !== undefined ? { listingTitle: changes.title } : {}),
            ...(changes.price !== undefined ? { price: changes.price } : {}),
          });
        }
        if (!chats.empty) await batch.commit();
      }
      metadata.before = Object.fromEntries(
        Object.keys(changes).map((key) => [key, (before as unknown as Record<string, unknown>)[key] ?? null]),
      );
      metadata.after = changes;
      auditAction = "LISTING_EDITED";
      break;
    }
  }

  if (input.reason && metadata.reason === undefined) metadata.reason = input.reason;
  await writeAuditLog(ctx, { action: auditAction, targetType: "listing", targetId: id, metadata });
  invalidateCache("stats");
  return mapListing(await ref.get());
}

/** Permanently deletes a listing, its photos, and every chat about it (messages and chat photos too). */
export async function deleteListingCompletely(ctx: AuditContext, id: string, reason: string | null) {
  const ref = col("listings").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Listing not found.");
  const listing = mapListing(snap);
  const db = adminDb();

  const photosDeleted = await deleteFilesByUrl(listing.images);
  const chats = await col("chats").where("listingId", "==", id).get();
  for (const chat of chats.docs) {
    await deleteFilesByPrefix(`chats/${chat.id}/`);
    await db.recursiveDelete(chat.ref);
  }
  await ref.delete();

  await writeAuditLog(ctx, {
    action: "LISTING_DELETED",
    targetType: "listing",
    targetId: id,
    metadata: { reason, title: listing.title, sellerUid: listing.seller.uid, photosDeleted, chatsDeleted: chats.size },
  });
  invalidateCache("stats");
  return { photosDeleted, chatsDeleted: chats.size };
}
