import "server-only";

import { FieldValue, type DocumentSnapshot } from "firebase-admin/firestore";

import type {
  AdminBookRequest,
  AdminBookRequestDetail,
  RequestOfferInfo,
  RequestStatus,
  RequestsResponse,
} from "@/types/admin";
import { REQUEST_STATUSES } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { cached, invalidateCache } from "../cache";
import { col, getManyByIds, num, record, str, strOrNull, tsToIso, tsToMillis } from "../firestore";
import { ApiError } from "../http";
import { notifyUser } from "../messaging";
import { userSummary } from "./mappers";

/**
 * Book Requests ("I need this book") → `book_requests/{id}` and `…/offers/{sellerUid}`.
 * Students post and manage their own requests in the app; the portal reads them and can take one
 * down (`status: "removed"` + `moderation`), which the app's rules then lock for the student.
 */

const SCAN_LIMIT = 1000;
const PAGE_LIMIT = 300;

/** Active requests past `expiresAt` count as expired until the daily job sweeps them. */
function effectiveStatus(d: Record<string, unknown>, nowMs: number): RequestStatus {
  const status = str(d.status);
  const expiresMs = tsToMillis(d.expiresAt);
  if (status === "active" && expiresMs !== null && expiresMs <= nowMs) return "expired";
  return (REQUEST_STATUSES as readonly string[]).includes(status) ? (status as RequestStatus) : "active";
}

export function mapBookRequest(
  snap: DocumentSnapshot,
  people: Map<string, DocumentSnapshot> = new Map(),
  nowMs = Date.now(),
): AdminBookRequest {
  const d = (snap.data() ?? {}) as Record<string, unknown>;
  const category = record(d.category);
  const location = record(d.location);
  const moderation = record(d.moderation);
  const uid = str(d.uid);
  return {
    id: snap.id,
    uid,
    requester: userSummary(people.get(uid)),
    userName: str(d.userName),
    title: str(d.title).trim(),
    author: str(d.author).trim(),
    note: str(d.note).trim(),
    category: { main: str(category?.main), sub: str(category?.sub), child: str(category?.child) },
    maxPrice: num(d.maxPrice),
    city: str(location?.city),
    area: str(location?.area),
    status: effectiveStatus(d, nowMs),
    offerCount: Math.max(0, num(d.offerCount)),
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
    expiresAt: tsToIso(d.expiresAt),
    fulfilledAt: tsToIso(d.fulfilledAt),
    moderation: moderation
      ? { reason: str(moderation.reason), byEmail: strOrNull(moderation.byEmail), at: tsToIso(moderation.at) }
      : null,
  };
}

function mapOffer(snap: DocumentSnapshot): RequestOfferInfo {
  const d = (snap.data() ?? {}) as Record<string, unknown>;
  return {
    sellerUid: str(d.sellerUid) || snap.id,
    sellerName: str(d.sellerName),
    listingId: str(d.listingId),
    listingTitle: str(d.listingTitle),
    listingImage: strOrNull(d.listingImage),
    price: num(d.price),
    message: str(d.message),
    source: d.source === "match" ? "match" : "seller",
    createdAt: tsToIso(d.createdAt),
  };
}

/** The newest requests (single-field order, no composite index), cached briefly. */
async function recentRequests(): Promise<{ items: AdminBookRequest[]; truncated: boolean }> {
  return cached("requests:recent", 20_000, async () => {
    const snap = await col("bookRequests").orderBy("createdAt", "desc").limit(SCAN_LIMIT).get();
    const people = await getManyByIds(
      col("users"),
      snap.docs.map((doc) => str(doc.get("uid"))),
    );
    const now = Date.now();
    return {
      items: snap.docs.map((doc) => mapBookRequest(doc, people, now)),
      truncated: snap.size >= SCAN_LIMIT,
    };
  });
}

export async function listRequests(params: { status: RequestStatus | "all"; q?: string }): Promise<RequestsResponse> {
  const { items, truncated } = await recentRequests();
  const counts = { all: items.length } as RequestsResponse["counts"];
  for (const status of REQUEST_STATUSES) counts[status] = 0;
  for (const r of items) counts[r.status]++;

  const q = params.q?.toLowerCase();
  const filtered = items.filter((r) => {
    if (params.status !== "all" && r.status !== params.status) return false;
    if (!q) return true;
    return [r.title, r.author, r.userName, r.requester?.name ?? "", r.requester?.email ?? "", r.city, r.uid, r.id].some((v) =>
      v.toLowerCase().includes(q),
    );
  });
  return { items: filtered.slice(0, PAGE_LIMIT), counts, truncated };
}

export async function getRequestDetail(id: string): Promise<AdminBookRequestDetail | null> {
  const ref = col("bookRequests").doc(id);
  const [snap, offersSnap] = await Promise.all([ref.get(), ref.collection("offers").get()]);
  if (!snap.exists) return null;
  const people = await getManyByIds(col("users"), [str(snap.get("uid"))]);
  const offers = offersSnap.docs
    .map(mapOffer)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  return { request: mapBookRequest(snap, people), offers };
}

/** A student's own requests (user page). */
export async function listUserRequests(uid: string): Promise<AdminBookRequest[]> {
  const snap = await col("bookRequests").where("uid", "==", uid).limit(50).get();
  const now = Date.now();
  return snap.docs
    .map((doc) => mapBookRequest(doc, new Map(), now))
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

type RequestAction = { action: "remove"; reason: string; notifyRequester: boolean } | { action: "restore"; reason?: string };

export async function applyRequestAction(ctx: AuditContext, id: string, input: RequestAction): Promise<AdminBookRequest> {
  const ref = col("bookRequests").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Request not found.");
  const stored = str(snap.get("status"));
  const title = str(snap.get("title"));
  const uid = str(snap.get("uid"));
  const metadata: Record<string, unknown> = { title, requesterUid: uid };

  if (input.action === "remove") {
    if (stored === "removed") throw new ApiError("CONFLICT", "This request is already removed.");
    await ref.update({
      status: "removed",
      updatedAt: FieldValue.serverTimestamp(),
      moderation: {
        reason: input.reason,
        previousStatus: stored || "active",
        byUid: ctx.session.uid,
        byEmail: ctx.session.email,
        at: FieldValue.serverTimestamp(),
      },
    });
    metadata.reason = input.reason;
    metadata.previousStatus = stored;
    if (input.notifyRequester && uid) {
      const result = await notifyUser(uid, {
        title: "Your book request was removed",
        body: `"${title}" was removed from KitabMandi: ${input.reason}`,
        type: "system",
      });
      metadata.requesterNotified = result.inApp;
    }
    await writeAuditLog(ctx, { action: "REQUEST_REMOVED", targetType: "book_request", targetId: id, metadata });
  } else {
    if (stored !== "removed") throw new ApiError("CONFLICT", "Only removed requests can be restored.");
    const previous = str(snap.get("moderation.previousStatus"));
    const next = ["active", "fulfilled", "closed", "expired"].includes(previous) ? previous : "active";
    await ref.update({ status: next, moderation: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() });
    metadata.restoredTo = next;
    if (input.reason) metadata.reason = input.reason;
    await writeAuditLog(ctx, { action: "REQUEST_RESTORED", targetType: "book_request", targetId: id, metadata });
  }

  invalidateCache("requests:");
  const after = await ref.get();
  const people = await getManyByIds(col("users"), [uid]);
  return mapBookRequest(after, people);
}
