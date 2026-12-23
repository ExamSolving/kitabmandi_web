import { STUDY_TAXONOMY, type TaxonomyMain, type TaxonomySub } from "@/config/study-taxonomy";
import type { StudyCategory, StudyTrack } from "@/types/study";

/**
 * Helpers for "My Class / My Exam" and the exam calendar. No server-only imports: used by API
 * validation, the portal's pages and the public exam calendar alike.
 */

export const TRACK_LABELS: Record<StudyTrack, string> = {
  school: "School",
  college: "College",
  exam: "Competitive exam",
};

const subIndex = new Map<string, { main: TaxonomyMain; sub: TaxonomySub }>();
for (const main of STUDY_TAXONOMY) for (const sub of main.subs) subIndex.set(sub.id, { main, sub });

export function findSub(subId: string): { main: TaxonomyMain; sub: TaxonomySub } | null {
  return subIndex.get(subId) ?? null;
}

/** Ids → a full category with names, or null when the ids don't exist (or don't belong together). */
export function resolveStudyCategory(subId: string, childId = ""): StudyCategory | null {
  const found = findSub(subId);
  if (!found) return null;
  const child = childId ? found.sub.children.find((c) => c.id === childId) : undefined;
  if (childId && !child) return null;
  return {
    mainId: found.main.id,
    subId: found.sub.id,
    childId: child?.id ?? "",
    main: found.main.name,
    sub: found.sub.name,
    child: child?.name ?? "",
  };
}

/** "CBSE · Class 10", "Engineering · Computer Science", or just "JEE Main" for exams (as in the app). */
export function studyCategoryLabel(category: Pick<StudyCategory, "mainId" | "sub" | "child">): string {
  if (!category.child) return category.sub;
  if (category.mainId === "competitive_exams") return category.child;
  return `${category.sub} · ${category.child}`;
}

/* ── Calendar days ───────────────────────────────────────────────────────── */

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "2027-02-31" and "22/01/2027" are not days. */
export function isIsoDay(value: string): boolean {
  const m = ISO_DAY.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

function dayNumber(isoDay: string): number {
  const m = ISO_DAY.exec(isoDay);
  if (!m) return Number.NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000;
}

/** Today's calendar day in a time zone (India by default, where every exam here takes place). */
export function todayIso(timeZone = "Asia/Kolkata", now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round(dayNumber(to) - dayNumber(from));
}

export type ExamPhase = "upcoming" | "today" | "ongoing" | "over";

export function examPhase(exam: { date: string; endDate: string | null }, today: string): ExamPhase {
  if (today < exam.date) return "upcoming";
  if (today === exam.date) return "today";
  if (today <= (exam.endDate ?? exam.date)) return "ongoing";
  return "over";
}

/** Soonest first, then by the admin's order. */
export function compareExams(a: { date: string; order?: number; name: string }, b: { date: string; order?: number; name: string }): number {
  return a.date.localeCompare(b.date) || (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name);
}

/** "jee-main-2027-session-1" from a name; used as the Firestore id of a new exam. */
export function examSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "exam"
  );
}
