import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getFirebaseAdminCredentials } from "@/lib/env.server";
import { adminDb } from "@/lib/firebase/admin";
import { compareExams, isIsoDay, todayIso } from "@/lib/study";
import type { ExamRecord, StudyCategory } from "@/types/study";

/**
 * The public exam calendar (/exams): active entries of the same `exams` collection the app reads,
 * managed on the portal's Exam calendar page. Cached ("hours") and tagged "exams", so a change in
 * the portal shows up on the next visit (see EXAMS_CACHE_TAG in server/admin/data/exams.ts).
 *
 * Without Firebase Admin credentials (local builds, previews) the page renders its empty state
 * instead of failing the build.
 */

const READ_TIMEOUT_MS = 8000;

function firestoreConfigured(): boolean {
  try {
    return getFirebaseAdminCredentials() !== null || Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS);
  } catch {
    return false;
  }
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function category(raw: unknown): StudyCategory {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    mainId: text(r.mainId),
    subId: text(r.subId),
    childId: text(r.childId),
    main: text(r.main),
    sub: text(r.sub),
    child: text(r.child),
  };
}

export async function getPublicExams(): Promise<ExamRecord[]> {
  "use cache";
  cacheTag("exams");
  cacheLife("hours");

  if (!firestoreConfigured()) return [];
  try {
    const snap = await Promise.race([
      adminDb().collection("exams").where("active", "==", true).get(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timed out")), READ_TIMEOUT_MS)),
    ]);
    const today = todayIso();
    const entries: Array<{ exam: ExamRecord; order: number }> = [];
    for (const doc of snap.docs) {
      const d = doc.data();
      const date = text(d.date);
      const name = text(d.name);
      if (!name || !isIsoDay(date)) continue;
      const end = text(d.endDate);
      const endDate = isIsoDay(end) && end > date ? end : null;
      if ((endDate ?? date) < today) continue; // finished
      entries.push({
        order: typeof d.order === "number" ? d.order : 0,
        exam: {
          id: doc.id,
          name,
          nameHi: text(d.nameHi),
          shortName: text(d.shortName),
          date,
          endDate,
          tentative: d.tentative === true,
          note: text(d.note),
          noteHi: text(d.noteHi),
          sourceUrl: /^https?:\/\//.test(text(d.sourceUrl)) ? text(d.sourceUrl) : "",
          category: category(d.category),
        },
      });
    }
    return entries
      .sort((a, b) => compareExams({ ...a.exam, order: a.order }, { ...b.exam, order: b.order }))
      .map((entry) => entry.exam);
  } catch (error) {
    console.warn("[exams] could not load the exam calendar:", (error as Error).message);
    return [];
  }
}
