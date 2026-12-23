import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { revalidateTag } from "next/cache";

import { adminDb } from "@/lib/firebase/admin";
import { compareExams, examSlug, resolveStudyCategory, todayIso } from "@/lib/study";
import type { AdminExam, ExamsResponse } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { cached, invalidateCache } from "../cache";
import { col, countQuery } from "../firestore";
import { ApiError } from "../http";
import { DEFAULT_EXAMS } from "./exam-defaults";
import { mapExam } from "./mappers";

/**
 * The exam calendar → `exams/{examId}`. The app reads active entries for the countdown and
 * reminders; the public website's /exams page shows them too (cache tag "exams", refreshed on
 * every change made here). Students can only read the collection; all writes happen here.
 */

/** Cache tag of the public website's exam calendar. */
export const EXAMS_CACHE_TAG = "exams";

export interface ExamInput {
  name: string;
  nameHi: string;
  shortName: string;
  date: string;
  endDate: string | null;
  tentative: boolean;
  note: string;
  noteHi: string;
  sourceUrl: string;
  subId: string;
  childId: string;
  active: boolean;
  order: number;
}

async function followers(examId: string): Promise<number | null> {
  try {
    return await countQuery(col("users").where("study.examIds", "array-contains", examId));
  } catch (error) {
    console.warn("[admin] exam follower count failed:", (error as Error).message);
    return null;
  }
}

export async function listExams(): Promise<ExamsResponse> {
  return cached("exams:list", 30_000, async () => {
    const snap = await col("exams").get();
    const counts = await Promise.all(snap.docs.map((doc) => followers(doc.id)));
    const exams = snap.docs.map((doc, i) => mapExam(doc, counts[i] ?? null)).sort(compareExams);
    const existing = new Set(snap.docs.map((doc) => doc.id));
    return { exams, defaultsMissing: missingDefaults(existing).length };
  });
}

function missingDefaults(existing: Set<string>) {
  const today = todayIso();
  // A default whose exam is already over is never worth adding.
  return DEFAULT_EXAMS.filter((exam) => !existing.has(exam.id) && (exam.endDate ?? exam.date) >= today);
}

function validate(input: ExamInput) {
  const category = resolveStudyCategory(input.subId, input.childId);
  if (!category) throw new ApiError("VALIDATION_ERROR", "Pick a category that exists in the app.");
  if (input.endDate && input.endDate <= input.date) {
    throw new ApiError("VALIDATION_ERROR", "The last day must be after the first day (leave it empty for a one-day exam).");
  }
  return category;
}

function toDocument(ctx: AuditContext, input: ExamInput) {
  const category = validate(input);
  return {
    name: input.name,
    nameHi: input.nameHi,
    shortName: input.shortName,
    date: input.date,
    endDate: input.endDate,
    tentative: input.tentative,
    note: input.note,
    noteHi: input.noteHi,
    sourceUrl: input.sourceUrl,
    category,
    active: input.active,
    order: input.order,
    updatedAt: FieldValue.serverTimestamp(),
    updatedByUid: ctx.session.uid,
    updatedByEmail: ctx.session.email,
  };
}

/** After every change: drop the portal's cached list and refresh the public calendar at once. */
function changed(): void {
  invalidateCache("exams:");
  try {
    revalidateTag(EXAMS_CACHE_TAG, { expire: 0 });
  } catch (error) {
    console.warn("[admin] could not refresh the public exam calendar:", (error as Error).message);
  }
}

export async function createExam(ctx: AuditContext, input: ExamInput): Promise<AdminExam> {
  const data = toDocument(ctx, input);
  const base = examSlug(input.name);
  let id = base;
  for (let n = 2; (await col("exams").doc(id).get()).exists; n++) {
    if (n > 30) throw new ApiError("CONFLICT", "Too many exams with this name. Change the name a little.");
    id = `${base}-${n}`;
  }
  const ref = col("exams").doc(id);
  await ref.create({ ...data, createdAt: FieldValue.serverTimestamp() });
  await writeAuditLog(ctx, {
    action: "EXAM_CREATED",
    targetType: "exam",
    targetId: id,
    metadata: { name: input.name, date: input.date, endDate: input.endDate, tentative: input.tentative },
  });
  changed();
  return mapExam(await ref.get(), 0);
}

export async function updateExam(ctx: AuditContext, examId: string, patch: Partial<ExamInput>): Promise<AdminExam> {
  const ref = col("exams").doc(examId);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Exam not found.");
  const current = mapExam(snap);
  const before: ExamInput = {
    name: current.name,
    nameHi: current.nameHi,
    shortName: current.shortName,
    date: current.date,
    endDate: current.endDate,
    tentative: current.tentative,
    note: current.note,
    noteHi: current.noteHi,
    sourceUrl: current.sourceUrl,
    subId: current.category.subId,
    childId: current.category.childId,
    active: current.active,
    order: current.order,
  };
  const merged: ExamInput = { ...before, ...patch };
  await ref.update(toDocument(ctx, merged));

  const fields = (Object.keys(patch) as Array<keyof ExamInput>).filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(merged[key]),
  );
  await writeAuditLog(ctx, {
    action: "EXAM_UPDATED",
    targetType: "exam",
    targetId: examId,
    metadata: {
      name: merged.name,
      fields,
      before: { date: current.date, endDate: current.endDate, tentative: current.tentative, active: current.active },
      after: { date: merged.date, endDate: merged.endDate, tentative: merged.tentative, active: merged.active },
    },
  });
  changed();
  return mapExam(await ref.get(), await followers(examId));
}

export async function deleteExam(ctx: AuditContext, examId: string): Promise<void> {
  const ref = col("exams").doc(examId);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Exam not found.");
  await ref.delete();
  // Students who followed it keep the id in study.examIds; the app ignores unknown ids and drops
  // them the next time the student saves their profile.
  await writeAuditLog(ctx, {
    action: "EXAM_DELETED",
    targetType: "exam",
    targetId: examId,
    metadata: { name: snap.get("name") ?? null, date: snap.get("date") ?? null },
  });
  changed();
}

/** Adds the built-in calendar's missing entries. Never overwrites an existing document. */
export async function addDefaultExams(ctx: AuditContext): Promise<{ added: number }> {
  const db = adminDb();
  const refs = DEFAULT_EXAMS.map((exam) => col("exams").doc(exam.id));
  const snaps = await db.getAll(...refs);
  const existing = new Set(snaps.filter((snap) => snap.exists).map((snap) => snap.id));
  const toAdd = missingDefaults(existing);
  if (toAdd.length > 0) {
    const batch = db.batch();
    for (const exam of toAdd) {
      batch.create(col("exams").doc(exam.id), {
        ...toDocument(ctx, { ...exam, active: true }),
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }
  await writeAuditLog(ctx, {
    action: "EXAMS_SEEDED",
    targetType: "exam",
    targetId: "defaults",
    metadata: { added: toAdd.length, ids: toAdd.map((exam) => exam.id) },
  });
  changed();
  return { added: toAdd.length };
}
