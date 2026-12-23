import "server-only";

import { z } from "zod";

import { isIsoDay } from "@/lib/study";
import {
  AUDIT_ACTIONS,
  BROADCAST_AUDIENCES,
  LISTING_CONDITIONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
  REQUEST_STATUSES,
  TICKET_STATUSES,
  USER_ACTIVITY_FILTERS,
  USER_SORTS,
} from "@/types/admin";

/** Zod schemas for every admin API input. Nothing from the browser is used unvalidated. */

/** A Firestore document id as used in a path segment (no slashes, not "." / "..", not reserved). */
export const docIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(256)
  .refine((v) => !v.includes("/") && v !== "." && v !== ".." && !/^__.*__$/.test(v), "Invalid id.");

const pageSize = z.coerce.number().int().min(5).max(100).default(25);
const cursor = z.string().max(600).optional();
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const sessionLoginBody = z.object({ idToken: z.string().min(100).max(5000) });

/* ── Users ───────────────────────────────────────────────────────────────── */

export const listUsersQuery = z.object({
  q: optionalText(120),
  status: z.enum(["all", "active", "disabled"]).default("all"),
  sort: z.enum(USER_SORTS).default("newest"),
  activity: z.enum(USER_ACTIVITY_FILTERS).default("any"),
  cursor,
  pageSize,
});

/** Up to 100 comma-separated uids (the rows on screen); empty = headline counts only. */
export const usersPresenceQuery = z.object({
  uids: z
    .string()
    .max(4000)
    .optional()
    .transform((v) => [...new Set((v ?? "").split(",").map((id) => id.trim()).filter(Boolean))])
    .pipe(z.array(docIdSchema).max(100)),
});

export const userActionBody = z.object({
  action: z.enum(["disable", "enable", "revoke_sessions", "reset_cooldown"]),
  reason: optionalText(500),
});

export const deleteUserBody = z.object({
  confirm: z.literal("DELETE"),
  reason: optionalText(500),
});

/* ── Listings ────────────────────────────────────────────────────────────── */

export const listListingsQuery = z.object({
  q: optionalText(120),
  status: z.enum(["all", "active", "sold", "removed", "deleted"]).default("all"),
  category: optionalText(80),
  featured: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  /** Complete sets only. */
  sets: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  cursor,
  pageSize,
});

const priceSchema = z.number().int().min(1).max(100_000);

export const listingPatchBody = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["feature", "unfeature", "restore", "mark_sold"]), reason: optionalText(500) }),
  z.object({
    action: z.literal("remove"),
    reason: z.string().trim().min(3, "Give a short reason.").max(500),
    notifySeller: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("edit"),
    changes: z
      .object({
        title: z.string().trim().min(5).max(120).optional(),
        description: z.string().trim().min(10).max(2000).optional(),
        price: priceSchema.optional(),
        condition: z.enum(LISTING_CONDITIONS).optional(),
      })
      .refine((c) => Object.values(c).some((v) => v !== undefined), "Nothing to change."),
    reason: optionalText(500),
  }),
]);

export const deleteListingBody = z.object({ reason: optionalText(500) });

/* ── Chats ───────────────────────────────────────────────────────────────── */

export const listChatsQuery = z.object({
  q: optionalText(160),
  cursor,
  pageSize,
});

/* ── Tickets ─────────────────────────────────────────────────────────────── */

export const listTicketsQuery = z.object({
  status: z.enum(["all", ...TICKET_STATUSES]).default("all"),
  cursor,
  pageSize,
});

export const ticketPatchBody = z
  .object({
    status: z.enum(TICKET_STATUSES).optional(),
    reply: z.string().trim().min(2).max(2000).optional(),
    notifyUser: z.boolean().default(true),
  })
  .refine((b) => b.status !== undefined || b.reply !== undefined, "Nothing to change.");

/* ── Reports ─────────────────────────────────────────────────────────────── */

export const listReportsQuery = z.object({
  status: z.enum(["all", ...REPORT_STATUSES]).default("open"),
  type: z.enum(["all", ...REPORT_TARGET_TYPES]).default("all"),
  /** Only reports against this student. */
  user: docIdSchema.optional(),
  cursor,
  pageSize,
});

export const reportPatchBody = z
  .object({
    status: z.enum(REPORT_STATUSES).optional(),
    /** Internal note for other staff; never shown to students. Empty string clears it. */
    note: z.string().trim().max(1000).optional(),
  })
  .refine((b) => b.status !== undefined || b.note !== undefined, "Nothing to change.");

/* ── FAQs ────────────────────────────────────────────────────────────────── */

const faqQuestion = z.string().trim().min(3).max(300);
const faqAnswer = z.string().trim().min(3).max(4000);
const faqOrder = z.number().int().min(0).max(9999);

export const faqCreateBody = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), name: z.string().trim().min(2).max(60) }),
  z.object({
    kind: z.literal("item"),
    categoryId: docIdSchema,
    question: faqQuestion,
    answer: faqAnswer,
    order: faqOrder.default(0),
  }),
]);

export const faqItemPatchBody = z
  .object({ question: faqQuestion.optional(), answer: faqAnswer.optional(), order: faqOrder.optional() })
  .refine((b) => Object.values(b).some((v) => v !== undefined), "Nothing to change.");

/* ── Notifications ───────────────────────────────────────────────────────── */

export const sendNotificationBody = z
  .object({
    audience: z.enum(BROADCAST_AUDIENCES),
    /** uid or email when audience = user */
    target: optionalText(200),
    /** audience = exam: students following this exam */
    examId: docIdSchema.optional(),
    /** audience = segment: students whose class / course / exam is this sub (and child) category */
    subId: docIdSchema.optional(),
    childId: optionalText(80),
    title: z.string().trim().min(3).max(80),
    body: z.string().trim().min(3).max(300),
    listingId: docIdSchema.optional(),
  })
  .refine((b) => b.audience !== "user" || Boolean(b.target), {
    message: "Enter the user's uid or email.",
    path: ["target"],
  })
  .refine((b) => b.audience !== "exam" || Boolean(b.examId), { message: "Pick an exam.", path: ["examId"] })
  .refine((b) => b.audience !== "segment" || Boolean(b.subId), {
    message: "Pick a class, course or exam.",
    path: ["subId"],
  });

/** Size of an exam or class audience, shown before sending. */
export const audienceSizeQuery = z
  .object({ examId: docIdSchema.optional(), subId: docIdSchema.optional(), childId: optionalText(80) })
  .refine((q) => Boolean(q.examId || q.subId), "Pass examId or subId.");

export const listBroadcastsQuery = z.object({ cursor, pageSize });

/* ── Book requests ───────────────────────────────────────────────────────── */

export const listRequestsQuery = z.object({
  status: z.enum(["all", ...REQUEST_STATUSES]).default("active"),
  q: optionalText(120),
});

export const requestActionBody = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("remove"),
    reason: z.string().trim().min(3).max(500),
    notifyRequester: z.boolean().default(true),
  }),
  z.object({ action: z.literal("restore"), reason: optionalText(500) }),
]);

/* ── Exam calendar ───────────────────────────────────────────────────────── */

const isoDay = z.string().trim().refine(isIsoDay, "Use a date like 2027-01-22.");

export const examBody = z.object({
  name: z.string().trim().min(3).max(120),
  nameHi: z.string().trim().max(160).default(""),
  shortName: z.string().trim().max(40).default(""),
  date: isoDay,
  /** Last day of a multi-day exam; empty or null for a one-day exam. */
  endDate: z
    .union([isoDay, z.literal(""), z.null()])
    .default(null)
    .transform((v) => (v ? v : null)),
  tentative: z.boolean().default(false),
  note: z.string().trim().max(400).default(""),
  noteHi: z.string().trim().max(500).default(""),
  sourceUrl: z
    .union([z.string().trim().max(300).url().refine((u) => /^https?:\/\//.test(u), "Use a web link."), z.literal("")])
    .default(""),
  subId: docIdSchema,
  childId: z.string().trim().max(80).default(""),
  active: z.boolean().default(true),
  order: z.coerce.number().int().min(0).max(999).default(0),
});

/** The list's on/off switch (PATCH); a full edit is a PUT with examBody. */
export const examActiveBody = z.object({ active: z.boolean() });

/* ── Book sets ───────────────────────────────────────────────────────────── */

const setItem = z.object({
  title: z.string().trim().min(1).max(80),
  subject: z.string().trim().max(40).default(""),
  core: z.boolean().default(true),
});

export const setTemplateBody = z.object({
  name: z.string().trim().min(3).max(80),
  nameHi: z.string().trim().max(100).default(""),
  variant: z.string().trim().max(40).default(""),
  variantHi: z.string().trim().max(60).default(""),
  subId: docIdSchema,
  childId: z.string().trim().max(80).default(""),
  session: z
    .union([z.string().trim().regex(/^\d{4}-\d{2}$/, "Use a session like 2026-27."), z.literal("")])
    .default(""),
  notice: z.string().trim().max(300).default(""),
  noticeHi: z.string().trim().max(400).default(""),
  items: z.array(setItem).min(2, "Add at least 2 books.").max(40, "A list can have up to 40 books."),
  active: z.boolean().default(true),
  order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const setTemplateActiveBody = z.object({ active: z.boolean() });

const monthDay = z
  .string()
  .trim()
  .regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "Use a date like 02-15 (month-day).");

export const setSeasonBody = z.object({
  mode: z.enum(["auto", "on", "off"]),
  start: monthDay,
  end: monthDay,
});

/* ── Settings ────────────────────────────────────────────────────────────── */

const version = z
  .string()
  .trim()
  .regex(/^\d+(\.\d+){0,3}$/, "Use a version like 1.0.6");

export const appConfigBody = z.object({
  latestVersion: version,
  minimumVersion: z.union([version, z.literal("")]),
  isMandatory: z.boolean(),
  updateMessage: z.string().trim().max(500),
  playStoreUrl: z.union([
    z
      .string()
      .trim()
      .url()
      .refine((u) => u.startsWith("https://play.google.com/"), "Must be a Google Play link."),
    z.literal(""),
  ]),
});

export const adsConfigBody = z.object({
  etag: z.string().min(1).max(200),
  values: z.record(z.string().regex(/^ads_[a-z0-9_]+$/), z.string().max(1000)),
});

export const adsAddMissingBody = z.object({
  etag: z.string().min(1).max(200),
});

/* ── Analytics & audit ───────────────────────────────────────────────────── */

export const analyticsQuery = z.object({
  range: z.enum(["7d", "30d", "90d", "year", "custom"]).default("30d"),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export const listAuditLogsQuery = z.object({
  action: z.enum(AUDIT_ACTIONS).optional(),
  cursor,
  pageSize,
});
