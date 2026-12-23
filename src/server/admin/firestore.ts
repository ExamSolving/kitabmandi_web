import "server-only";

import {
  FieldPath,
  Timestamp,
  type CollectionReference,
  type DocumentData,
  type DocumentSnapshot,
  type Query,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import type { Page } from "@/types/admin";

import { decodeCursor, encodeCursor, type PageCursor } from "./http";

/**
 * Firestore access helpers for the admin data layer.
 *
 * Collection names and paths are exactly the ones the KitabMandi Flutter app and Cloud Functions
 * use (see the app's datasources). Nothing is renamed; the portal only adds optional fields
 * (`adminDisabled`, `moderation`, `adminReply`…) and two server-only collections.
 */
export const COLLECTIONS = {
  users: "users",
  listings: "listings",
  chats: "chats",
  appConfig: "app_config",
  helpSupport: "help_support",
  /** Report & Block: students create reports (create-only rule); only the portal reads them. */
  reports: "reports",
  /** Server-only (Admin SDK). No client rule exists, so app users can never read or write it. */
  adminAuditLogs: "adminAuditLogs",
  /** Server-only log of notifications sent from the portal. */
  adminBroadcasts: "adminBroadcasts",
  /** Book Requests: students post and manage their own; the portal moderates. */
  bookRequests: "book_requests",
  /** Exam calendar: students read it (rule: read-only), only the portal writes it. */
  exams: "exams",
  /** Complete Sets: standard book list per class/course (rule: read-only), written here. */
  setTemplates: "set_templates",
} as const;

export const SUBCOLLECTIONS = {
  messages: "messages",
  notifications: "notifications",
  wishlist: "wishlist",
} as const;

/** The app's 7-day listing limit (ListingCooldown.period in the app). */
export const LISTING_COOLDOWN_DAYS = 7;
export const TIME_ZONE = "Asia/Kolkata";
export const DAY_MS = 24 * 60 * 60 * 1000;

export function col(name: keyof typeof COLLECTIONS): CollectionReference<DocumentData> {
  return adminDb().collection(COLLECTIONS[name]);
}

/** help_support/tickets/items */
export function ticketsCol(): CollectionReference<DocumentData> {
  return col("helpSupport").doc("tickets").collection("items");
}

/** help_support/faq/categories */
export function faqCategoriesCol(): CollectionReference<DocumentData> {
  return col("helpSupport").doc("faq").collection("categories");
}

/* ── Serialisation ───────────────────────────────────────────────────────── */

export function tsToIso(value: unknown): string | null {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === "object" && typeof (value as { toDate?: unknown }).toDate === "function") {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return null;
    }
  }
  return null;
}

export function tsToMillis(value: unknown): number | null {
  if (value instanceof Timestamp) return value.toMillis();
  if (value instanceof Date) return value.getTime();
  return null;
}

export function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function strOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

export function num(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function bool(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function strArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/* ── Dates (IST "today") ─────────────────────────────────────────────────── */

const istDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Midnight of the current day in Asia/Kolkata (IST has no DST: +05:30 all year). */
export function startOfTodayIst(now = new Date()): Date {
  return new Date(`${istDay.format(now)}T00:00:00+05:30`);
}

export function daysAgo(days: number, now = new Date()): Date {
  return new Date(now.getTime() - days * DAY_MS);
}

/* ── Keyset pagination ───────────────────────────────────────────────────── */

export interface PaginateOptions {
  /** Field the query is ordered by (the first orderBy). */
  orderField: string;
  direction: "asc" | "desc";
  pageSize: number;
  cursor?: string;
  orderValueOf: (doc: QueryDocumentSnapshot) => unknown;
}

/**
 * Runs `base` ordered by `orderField` + document id with keyset pagination. Fetches pageSize + 1
 * documents to know whether a next page exists; never loads a whole collection.
 */
export async function paginate<T>(
  base: Query,
  options: PaginateOptions,
  map: (doc: QueryDocumentSnapshot) => T,
): Promise<Page<T>> {
  const { orderField, direction, pageSize, orderValueOf } = options;
  const cursor: PageCursor | null = decodeCursor(options.cursor);

  let query = base.orderBy(orderField, direction).orderBy(FieldPath.documentId(), direction);
  if (cursor) query = query.startAfter(cursorValueToFirestore(cursor.v), cursor.id);

  const snap = await query.limit(pageSize + 1).get();
  const docs = snap.docs.slice(0, pageSize);
  const last = docs[docs.length - 1];
  const nextCursor =
    snap.docs.length > pageSize && last
      ? encodeCursor({ v: cursorValueFromFirestore(orderValueOf(last)), id: last.id })
      : null;
  return { items: docs.map(map), nextCursor, pageSize };
}

/** Timestamps travel in cursors as "ts:<millis>" so they round-trip exactly. */
function cursorValueFromFirestore(value: unknown): string | number {
  if (value instanceof Timestamp) return `ts:${value.toMillis()}`;
  if (typeof value === "number") return value;
  if (typeof value === "string") return `s:${value}`;
  return "ts:0";
}

function cursorValueToFirestore(value: string | number): Timestamp | number | string {
  if (typeof value === "number") return value;
  if (value.startsWith("ts:")) return Timestamp.fromMillis(Number(value.slice(3)) || 0);
  if (value.startsWith("s:")) return value.slice(2);
  return value;
}

/* ── Batched lookups (no N+1) ────────────────────────────────────────────── */

export async function getManyByIds(
  collection: CollectionReference<DocumentData>,
  ids: Iterable<string>,
): Promise<Map<string, DocumentSnapshot<DocumentData>>> {
  const unique = [...new Set([...ids].filter((id) => typeof id === "string" && id.length > 0))];
  const result = new Map<string, DocumentSnapshot<DocumentData>>();
  if (unique.length === 0) return result;
  const db = adminDb();
  const groups = await Promise.all(
    chunk(unique, 100).map((ids) => db.getAll(...ids.map((id) => collection.doc(id)))),
  );
  for (const group of groups) {
    for (const snap of group) if (snap.exists) result.set(snap.id, snap);
  }
  return result;
}

/** Count aggregation: one read per 1,000 index entries, never loads documents. */
export async function countQuery(query: Query): Promise<number> {
  const snap = await query.count().get();
  return snap.data().count;
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export { FieldPath, Timestamp };
