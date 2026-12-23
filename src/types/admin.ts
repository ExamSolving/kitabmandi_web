/**
 * DTOs shared by the admin API (src/app/api/admin) and the admin UI (src/features/admin).
 * Timestamps travel as ISO strings; missing values are null, never undefined.
 */
import type { AdminRole } from "@/server/admin/auth/roles";

import type { ListingSetInfo, SetSeasonConfig, SetTemplateRecord } from "./sets";
import type { ExamRecord, StudyProfileInfo } from "./study";

export type { AdminRole };
export type { ExamRecord, StudyCategory, StudyProfileInfo, StudyTrack } from "./study";

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
  pageSize: number;
}

export interface AdminSessionInfo {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: AdminRole;
  expiresAt: string;
}

/* ── Users ───────────────────────────────────────────────────────────────── */

export interface AdminUser {
  uid: string;
  name: string;
  email: string | null;
  phone: string | null;
  photoUrl: string | null;
  provider: string | null;
  platform: string | null;
  createdAt: string | null;
  /** Last activity the app reported (opening the app, every 2 minutes while open, leaving it, chat). */
  lastSeen: string | null;
  /** Set by the chat screen: true while a chat is open. */
  isOnline: boolean;
  /** Set by app versions with the activity heartbeat: true while the app is in the foreground. */
  appOpen: boolean | null;
  /** Has a push token, so pushes reach the phone. */
  pushEnabled: boolean;
  hasLocation: boolean;
  lastListingAt: string | null;
  /** When the 7-day listing limit lets them post again; null = can post now. */
  nextListingAllowedAt: string | null;
  /** Disabled from the portal (sign-in blocked in Firebase Auth). */
  adminDisabled: boolean;
  moderationReason: string | null;
  /** "My Class / My Exam" from the app, or null when the student hasn't set it up. */
  study: StudyProfileInfo | null;
}

export interface UserSummary {
  uid: string;
  name: string;
  email: string | null;
  photoUrl: string | null;
}

export interface AdminAuthRecord {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  disabled: boolean;
  providers: string[];
  creationTime: string | null;
  lastSignInTime: string | null;
  role: AdminRole | null;
}

export interface AdminUserDetail {
  user: AdminUser;
  auth: AdminAuthRecord | null;
  listingCounts: Record<ListingStatus, number>;
  listings: AdminListing[];
  chats: AdminChat[];
  tickets: AdminTicket[];
  /** Book requests the student posted, newest first. */
  requests: AdminBookRequest[];
  /** The exams in user.study.examIds that still exist in the calendar. */
  studyExams: Array<Pick<ExamRecord, "id" | "name" | "date" | "endDate" | "tentative">>;
}

export type UserAdminAction = "disable" | "enable" | "revoke_sessions" | "reset_cooldown";

/* ── User activity ───────────────────────────────────────────────────────── */

/**
 * "Active now" = the app reported activity within this window and has not said it went to the
 * background. The app pings every 2 minutes while open, so 5 minutes allows for a missed ping and
 * still clears phones that died or lost signal without saying goodbye.
 */
export const ACTIVE_NOW_WINDOW_MS = 5 * 60 * 1000;

export const USER_SORTS = ["newest", "recent", "oldest", "name"] as const;
export type UserSort = (typeof USER_SORTS)[number];

export const USER_ACTIVITY_FILTERS = ["any", "now", "24h", "7d", "30d", "inactive30"] as const;
export type UserActivityFilter = (typeof USER_ACTIVITY_FILTERS)[number];

export interface UserPresence {
  lastSeen: string | null;
  appOpen: boolean | null;
  isOnline: boolean;
}

export interface UserActivitySummary {
  activeNow: number;
  last24h: number;
  last7d: number;
}

export interface UsersPresenceResponse {
  /** Server clock, so the browser can correct for its own clock being off. */
  now: string;
  users: Record<string, UserPresence>;
  summary: UserActivitySummary;
}

/** The same rule on the server (filters, counts) and in the browser (live labels). */
export function isActiveNow(presence: UserPresence, nowMs: number): boolean {
  if (!presence.lastSeen) return false;
  const seen = Date.parse(presence.lastSeen);
  if (!Number.isFinite(seen) || nowMs - seen > ACTIVE_NOW_WINDOW_MS) return false;
  // App versions with the heartbeat report appOpen; older ones only flag isOnline inside a chat.
  return presence.appOpen ?? presence.isOnline;
}

/* ── Listings ────────────────────────────────────────────────────────────── */

export const LISTING_STATUSES = ["active", "sold", "removed", "deleted"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const LISTING_CONDITIONS = ["New", "Like New", "Used"] as const;

/** The app's main categories, in the app's order (KitabMandi/assets/data/categories.json). */
export const LISTING_CATEGORIES = [
  "School Books",
  "College Books",
  "Competitive Exams",
  "Notes & Study Material",
  "Reference Books",
  "Children's Books",
  "Magazines",
  "Stationery",
  "Electronics",
  "Others",
] as const;

export interface AdminListing {
  id: string;
  title: string;
  description: string;
  price: number;
  category: { main: string; sub: string; child: string };
  condition: string;
  images: string[];
  status: ListingStatus;
  isSold: boolean;
  isFeatured: boolean;
  views: number;
  seller: { uid: string; name: string; email: string | null };
  location: { city: string; state: string; fullAddress: string; hasCoordinates: boolean };
  createdAt: string | null;
  updatedAt: string | null;
  soldAt: string | null;
  deletedAt: string | null;
  moderation: { reason: string | null; by: string | null; at: string | null } | null;
  /** Complete set: the books inside (null for a single item). */
  set: ListingSetInfo | null;
}

export interface AdminListingDetail {
  listing: AdminListing;
  seller: AdminUser | null;
  chats: AdminChat[];
}

export type ListingAdminAction = "feature" | "unfeature" | "remove" | "restore" | "mark_sold";

/* ── Chats ───────────────────────────────────────────────────────────────── */

export interface AdminChat {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImage: string | null;
  price: number | null;
  buyerId: string;
  sellerId: string;
  buyer: UserSummary | null;
  seller: UserSummary | null;
  lastMessage: string;
  lastSenderId: string | null;
  lastMessageTime: string | null;
  unreadCount: number;
}

export interface AdminChatMessage {
  id: string;
  senderId: string;
  receiverId: string | null;
  type: "text" | "image";
  message: string;
  imageUrl: string | null;
  imageExpired: boolean;
  isSeen: boolean;
  timestamp: string | null;
}

export interface AdminChatDetail {
  chat: AdminChat;
  listing: AdminListing | null;
  messages: AdminChatMessage[];
  /** True when the conversation is longer than what was loaded. */
  truncated: boolean;
}

/* ── Support tickets ─────────────────────────────────────────────────────── */

export const TICKET_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface AdminTicket {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: TicketStatus;
  userId: string;
  userEmail: string | null;
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/* ── Reports (Report & Block from the app) ───────────────────────────────── */

export const REPORT_STATUSES = ["open", "reviewing", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** `chat` = a person reported from inside a conversation; `user` is reserved for profile reports. */
export const REPORT_TARGET_TYPES = ["listing", "chat", "user", "request"] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

/** Reason codes the app sends (lib/widgets/report_sheet.dart), with the English the student saw. */
export const REPORT_REASON_LABELS: Record<string, string> = {
  prohibited: "Prohibited or illegal item",
  fake: "Fake or counterfeit book",
  scam: "Scam or fraud",
  wrong_info: "Wrong price or details",
  duplicate: "Duplicate or spam listing",
  offensive: "Offensive content",
  harassment: "Harassment or abuse",
  spam: "Spam or unwanted messages",
  inappropriate: "Inappropriate messages or photos",
  fake_profile: "Fake profile",
  other: "Something else",
};

export function reportReasonLabel(reason: string): string {
  return REPORT_REASON_LABELS[reason] ?? (reason || "—");
}

export interface AdminReport {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details: string;
  status: ReportStatus;
  platform: string | null;
  reporterUid: string;
  reporter: UserSummary | null;
  reportedUid: string;
  reported: UserSummary | null;
  /** All reports filed against the reported person, any status. */
  reportsAgainstUser: number;
  listingId: string | null;
  chatId: string | null;
  /** Title when the report was filed (the listing may have changed or gone since). */
  listingTitle: string | null;
  /** The listing as it is now; null when it no longer exists or none is linked. */
  listing: { id: string; title: string; status: ListingStatus; image: string | null } | null;
  adminNote: string | null;
  resolvedAt: string | null;
  resolvedByEmail: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/* ── Help content (FAQs) ─────────────────────────────────────────────────── */

export interface FaqItem {
  id: string;
  categoryId: string;
  question: string;
  answer: string;
  order: number;
  createdAt: string | null;
}

export interface FaqCategory {
  id: string;
  items: FaqItem[];
}

/* ── Notifications ───────────────────────────────────────────────────────── */

export interface BroadcastRecord {
  id: string;
  title: string;
  body: string;
  /** exam = students following one exam; segment = one class / course / exam category. */
  audience: BroadcastAudience;
  targetUid: string | null;
  targetLabel: string | null;
  listingId: string | null;
  recipients: number;
  pushSent: number;
  pushFailed: number;
  createdAt: string | null;
  createdByEmail: string | null;
}

export interface BroadcastResult {
  broadcast: BroadcastRecord;
}

export const BROADCAST_AUDIENCES = ["all", "user", "exam", "segment"] as const;
export type BroadcastAudience = (typeof BROADCAST_AUDIENCES)[number];

/** How many students a targeted notification would reach. */
export interface AudienceSize {
  students: number;
  /** Of those, how many have push turned on (null when not counted). */
  reachable: number | null;
}

/* ── Book requests ("I need this book") ──────────────────────────────────── */

/** `expired` also covers active requests past `expiresAt` that the daily job hasn't swept yet. */
export const REQUEST_STATUSES = ["active", "fulfilled", "closed", "expired", "removed"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export interface AdminBookRequest {
  id: string;
  uid: string;
  requester: UserSummary | null;
  /** Name stored on the request when it was posted. */
  userName: string;
  title: string;
  author: string;
  note: string;
  category: { main: string; sub: string; child: string };
  /** 0 = no budget given. */
  maxPrice: number;
  city: string;
  area: string;
  status: RequestStatus;
  offerCount: number;
  createdAt: string | null;
  updatedAt: string | null;
  expiresAt: string | null;
  fulfilledAt: string | null;
  moderation: { reason: string; byEmail: string | null; at: string | null } | null;
}

export interface RequestOfferInfo {
  sellerUid: string;
  sellerName: string;
  listingId: string;
  listingTitle: string;
  listingImage: string | null;
  price: number;
  message: string;
  /** seller = offered by the seller; match = found by the matcher when the book was listed. */
  source: "seller" | "match";
  createdAt: string | null;
}

export interface AdminBookRequestDetail {
  request: AdminBookRequest;
  offers: RequestOfferInfo[];
}

export interface RequestsResponse {
  items: AdminBookRequest[];
  counts: Record<RequestStatus | "all", number>;
  /** Only the newest 1,000 requests were looked at. */
  truncated: boolean;
}

export type RequestAdminAction = "remove" | "restore";

/* ── Exam calendar ───────────────────────────────────────────────────────── */

export interface AdminExam extends ExamRecord {
  /** Hidden from the app and the website when false. */
  active: boolean;
  /** Tie-breaker between exams on the same day (lower first). */
  order: number;
  createdAt: string | null;
  updatedAt: string | null;
  updatedByEmail: string | null;
  /** Students following this exam in the app; null when it could not be counted. */
  followers: number | null;
}

export interface ExamsResponse {
  exams: AdminExam[];
  /** Built-in default exams (the researched calendar) not in Firestore yet. */
  defaultsMissing: number;
}

/* ── Book sets (Complete Sets) ───────────────────────────────────────────── */

export interface AdminSetTemplate extends SetTemplateRecord {
  /** Hidden from the app and the website when false. */
  active: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  updatedByEmail: string | null;
  /** Live set listings made from this list; null when it could not be counted. */
  listings: number | null;
}

export interface SetTemplatesResponse {
  templates: AdminSetTemplate[];
  /** Built-in lists (CBSE Classes 1–12) not in Firestore yet. */
  defaultsMissing: number;
  season: SetSeasonConfig & { saved: boolean; updatedAt: string | null; updatedByEmail: string | null };
  /** Live set listings in the app; null when it could not be counted. */
  liveSets: number | null;
}

/* ── App settings ────────────────────────────────────────────────────────── */

export interface AppUpdateConfig {
  exists: boolean;
  latestVersion: string;
  minimumVersion: string;
  isMandatory: boolean;
  updateMessage: string;
  playStoreUrl: string;
}

export interface AdsParameter {
  key: string;
  description: string;
  valueType: "BOOLEAN" | "NUMBER" | "STRING";
  value: string;
  /** True when the value comes from a condition or is not a plain default (left untouched here). */
  conditional: boolean;
}

export interface AdsConfigInfo {
  etag: string;
  versionNumber: string | null;
  updateTime: string | null;
  updatedBy: string | null;
  parameters: AdsParameter[];
  /** Parameters the current app reads that Remote Config doesn't have yet. */
  missing: Array<{ key: string; description: string }>;
}

/* ── Dashboard & analytics ───────────────────────────────────────────────── */

export interface TimeSeriesPoint {
  /** Bucket start (ISO). */
  date: string;
  value: number;
}

export interface DashboardStats {
  generatedAt: string;
  users: {
    total: number;
    newToday: number;
    newThisWeek: number;
    newThisMonth: number;
    pushEnabled: number;
    disabled: number;
  };
  listings: {
    active: number;
    sold: number;
    removed: number;
    deleted: number;
    featured: number;
    newToday: number;
    newThisWeek: number;
  };
  chats: { total: number; activeThisWeek: number };
  tickets: { open: number; inProgress: number };
  reports: { open: number };
  categories: Array<{ name: string; active: number }>;
  series: { signups: TimeSeriesPoint[]; listings: TimeSeriesPoint[] };
  recent: { listings: AdminListing[]; users: AdminUser[]; tickets: AdminTicket[] };
}

export type AnalyticsRangeKey = "7d" | "30d" | "90d" | "year" | "custom";
export type AnalyticsGranularity = "day" | "week" | "month";

export interface AnalyticsReport {
  generatedAt: string;
  from: string;
  to: string;
  granularity: AnalyticsGranularity;
  totals: { signups: number; listings: number; sold: number };
  series: { signups: TimeSeriesPoint[]; listings: TimeSeriesPoint[]; sold: TimeSeriesPoint[] };
  sellThrough: number | null;
}

/* ── Audit ───────────────────────────────────────────────────────────────── */

export const AUDIT_ACTIONS = [
  "ADMIN_LOGIN",
  "ADMIN_LOGOUT",
  "USER_DISABLED",
  "USER_ENABLED",
  "USER_SESSIONS_REVOKED",
  "USER_COOLDOWN_RESET",
  "USER_DELETED",
  "LISTING_FEATURED",
  "LISTING_UNFEATURED",
  "LISTING_REMOVED",
  "LISTING_RESTORED",
  "LISTING_MARKED_SOLD",
  "LISTING_EDITED",
  "LISTING_DELETED",
  "CHAT_VIEWED",
  "CHAT_DELETED",
  "TICKET_UPDATED",
  "TICKET_REPLIED",
  "REPORT_UPDATED",
  "FAQ_CREATED",
  "FAQ_UPDATED",
  "FAQ_DELETED",
  "FAQ_CATEGORY_DELETED",
  "NOTIFICATION_SENT",
  "APP_CONFIG_UPDATED",
  "ADS_CONFIG_UPDATED",
  "EXAM_CREATED",
  "EXAM_UPDATED",
  "EXAM_DELETED",
  "EXAMS_SEEDED",
  "REQUEST_REMOVED",
  "REQUEST_RESTORED",
  "SET_TEMPLATE_CREATED",
  "SET_TEMPLATE_UPDATED",
  "SET_TEMPLATE_DELETED",
  "SET_TEMPLATES_SEEDED",
  "SET_SEASON_UPDATED",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  ip: string | null;
  createdAt: string | null;
}
