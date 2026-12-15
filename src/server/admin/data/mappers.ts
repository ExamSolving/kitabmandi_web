import "server-only";

import type { DocumentSnapshot } from "firebase-admin/firestore";

import type {
  AdminChat,
  AdminChatMessage,
  AdminListing,
  AdminReport,
  AdminTicket,
  AdminUser,
  AuditLogEntry,
  BroadcastRecord,
  FaqItem,
  ListingStatus,
  ReportStatus,
  ReportTargetType,
  TicketStatus,
  UserSummary,
} from "@/types/admin";
import { REPORT_STATUSES, REPORT_TARGET_TYPES, TICKET_STATUSES } from "@/types/admin";

import {
  DAY_MS,
  LISTING_COOLDOWN_DAYS,
  bool,
  num,
  record,
  str,
  strArray,
  strOrNull,
  tsToIso,
  tsToMillis,
} from "../firestore";

/** Firestore documents → DTOs. Field names follow the Flutter app exactly. */

type Snap = DocumentSnapshot;

function data(snap: Snap): Record<string, unknown> {
  return (snap.data() ?? {}) as Record<string, unknown>;
}

/* ── Users ───────────────────────────────────────────────────────────────── */

export function mapUser(snap: Snap): AdminUser {
  const d = data(snap);
  const location = record(d.location);
  const lastListingMs = tsToMillis(d.lastListingAt);
  const nextAllowedMs = lastListingMs === null ? null : lastListingMs + LISTING_COOLDOWN_DAYS * DAY_MS;
  const moderation = record(d.moderation);
  return {
    uid: snap.id,
    name: str(d.name).trim() || "Unnamed user",
    email: strOrNull(d.email),
    phone: strOrNull(d.phone),
    photoUrl: strOrNull(d.photoUrl),
    provider: strOrNull(d.provider),
    platform: strOrNull(d.platform),
    createdAt: tsToIso(d.createdAt),
    lastSeen: tsToIso(d.lastSeen),
    isOnline: bool(d.isOnline),
    appOpen: typeof d.appOpen === "boolean" ? d.appOpen : null,
    pushEnabled: typeof d.fcmToken === "string" && d.fcmToken.length > 0,
    hasLocation: typeof location?.lat === "number" && typeof location?.long === "number",
    lastListingAt: tsToIso(d.lastListingAt),
    nextListingAllowedAt:
      nextAllowedMs !== null && nextAllowedMs > Date.now() ? new Date(nextAllowedMs).toISOString() : null,
    adminDisabled: bool(d.adminDisabled),
    moderationReason: strOrNull(moderation?.reason),
  };
}

export function userSummary(snap: Snap | undefined): UserSummary | null {
  if (!snap?.exists) return null;
  const d = data(snap);
  return {
    uid: snap.id,
    name: str(d.name).trim() || "Unnamed user",
    email: strOrNull(d.email),
    photoUrl: strOrNull(d.photoUrl),
  };
}

/* ── Listings ────────────────────────────────────────────────────────────── */

export function listingStatusOf(d: Record<string, unknown>): ListingStatus {
  const status = str(d.status);
  if (status === "deleted") return "deleted";
  if (status === "removed") return "removed";
  if (status === "sold" || d.isSold === true) return "sold";
  // Missing status = a listing from before statuses existed; the app treats it as active.
  return "active";
}

export function mapListing(snap: Snap): AdminListing {
  const d = data(snap);
  const category = record(d.category);
  const location = record(d.location);
  const seller = record(d.seller);
  const moderation = record(d.moderation);
  return {
    id: snap.id,
    title: str(d.title).trim() || "Untitled listing",
    description: str(d.description),
    price: num(d.price),
    category: { main: str(category?.main), sub: str(category?.sub), child: str(category?.child) },
    condition: str(d.condition),
    images: strArray(d.images),
    status: listingStatusOf(d),
    isSold: bool(d.isSold),
    isFeatured: bool(d.isFeatured),
    views: num(d.views),
    seller: { uid: str(seller?.uid), name: str(seller?.name).trim() || "Unknown seller", email: strOrNull(seller?.email) },
    location: {
      city: str(location?.city),
      state: str(location?.state),
      fullAddress: str(location?.fullAddress),
      hasCoordinates: typeof location?.lat === "number" && typeof location?.long === "number",
    },
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
    soldAt: tsToIso(d.soldAt),
    deletedAt: tsToIso(d.deletedAt),
    moderation: moderation
      ? { reason: strOrNull(moderation.reason), by: strOrNull(moderation.byEmail), at: tsToIso(moderation.at) }
      : null,
  };
}

/* ── Chats ───────────────────────────────────────────────────────────────── */

export function mapChat(snap: Snap, users?: Map<string, Snap>): AdminChat {
  const d = data(snap);
  const buyerId = str(d.buyerId);
  const sellerId = str(d.sellerId);
  return {
    id: snap.id,
    listingId: str(d.listingId),
    listingTitle: str(d.listingTitle).trim() || "Listing",
    listingImage: strOrNull(d.listingImage),
    price: typeof d.price === "number" ? d.price : null,
    buyerId,
    sellerId,
    buyer: userSummary(users?.get(buyerId)),
    seller: userSummary(users?.get(sellerId)),
    lastMessage: str(d.lastMessage),
    lastSenderId: strOrNull(d.lastSenderId),
    lastMessageTime: tsToIso(d.lastMessageTime),
    unreadCount: num(d.unreadCount),
  };
}

export function mapMessage(snap: Snap): AdminChatMessage {
  const d = data(snap);
  return {
    id: snap.id,
    senderId: str(d.senderId),
    receiverId: strOrNull(d.receiverId),
    type: d.type === "image" ? "image" : "text",
    message: str(d.message),
    imageUrl: strOrNull(d.imageUrl),
    imageExpired: bool(d.imageExpired),
    isSeen: bool(d.isSeen),
    timestamp: tsToIso(d.timestamp),
  };
}

/* ── Tickets ─────────────────────────────────────────────────────────────── */

export function mapTicket(snap: Snap): AdminTicket {
  const d = data(snap);
  const status = str(d.status, "open");
  return {
    id: snap.id,
    title: str(d.title).trim() || "(no title)",
    description: str(d.description),
    category: str(d.category),
    priority: str(d.priority),
    status: (TICKET_STATUSES as readonly string[]).includes(status) ? (status as TicketStatus) : "open",
    userId: str(d.userId),
    userEmail: strOrNull(d.userEmail),
    adminReply: strOrNull(d.adminReply),
    repliedAt: tsToIso(d.repliedAt),
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

/* ── Reports ─────────────────────────────────────────────────────────────── */

/** Report fields only; `withReportContext` (data/reports.ts) fills in people and the listing. */
export function mapReport(snap: Snap): AdminReport {
  const d = data(snap);
  const status = str(d.status, "open");
  const targetType = str(d.targetType, "listing");
  return {
    id: snap.id,
    targetType: (REPORT_TARGET_TYPES as readonly string[]).includes(targetType) ? (targetType as ReportTargetType) : "listing",
    targetId: str(d.targetId),
    reason: str(d.reason, "other"),
    details: str(d.details),
    status: (REPORT_STATUSES as readonly string[]).includes(status) ? (status as ReportStatus) : "open",
    platform: strOrNull(d.platform),
    reporterUid: str(d.reporterUid),
    reporter: null,
    reportedUid: str(d.reportedUid),
    reported: null,
    reportsAgainstUser: 0,
    listingId: strOrNull(d.listingId),
    chatId: strOrNull(d.chatId),
    listingTitle: strOrNull(d.listingTitle),
    listing: null,
    adminNote: strOrNull(d.adminNote),
    resolvedAt: tsToIso(d.resolvedAt),
    resolvedByEmail: strOrNull(d.resolvedByEmail),
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

/* ── FAQs ────────────────────────────────────────────────────────────────── */

export function mapFaqItem(snap: Snap, categoryId: string): FaqItem {
  const d = data(snap);
  return {
    id: snap.id,
    categoryId,
    // The app also reads the misspelt keys some console entries were saved with.
    question: str(d.question) || str(d.uestion),
    answer: str(d.answer) || str(d.nswer),
    order: num(d.order),
    createdAt: tsToIso(d.createdAt),
  };
}

/* ── Admin collections ───────────────────────────────────────────────────── */

export function mapAuditLog(snap: Snap): AuditLogEntry {
  const d = data(snap);
  return {
    id: snap.id,
    actorUid: str(d.actorUid),
    actorEmail: strOrNull(d.actorEmail),
    actorRole: strOrNull(d.actorRole),
    action: str(d.action),
    targetType: str(d.targetType),
    targetId: str(d.targetId),
    metadata: record(d.metadata) ?? {},
    ip: strOrNull(d.ip),
    createdAt: tsToIso(d.createdAt),
  };
}

export function mapBroadcast(snap: Snap): BroadcastRecord {
  const d = data(snap);
  return {
    id: snap.id,
    title: str(d.title),
    body: str(d.body),
    audience: d.audience === "user" ? "user" : "all",
    targetUid: strOrNull(d.targetUid),
    targetLabel: strOrNull(d.targetLabel),
    listingId: strOrNull(d.listingId),
    recipients: num(d.recipients),
    pushSent: num(d.pushSent),
    pushFailed: num(d.pushFailed),
    createdAt: tsToIso(d.createdAt),
    createdByEmail: strOrNull(d.createdByEmail),
  };
}
