import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { revalidateTag } from "next/cache";

import { adminDb } from "@/lib/firebase/admin";
import { DEFAULT_SET_SEASON, isMonthDay, setTemplateSlug } from "@/lib/sets";
import { resolveStudyCategory } from "@/lib/study";
import type { AdminSetTemplate, SetTemplatesResponse } from "@/types/admin";
import type { SetSeasonConfig, SetTemplateItem } from "@/types/sets";

import { writeAuditLog, type AuditContext } from "../audit";
import { cached, invalidateCache } from "../cache";
import { col, countQuery } from "../firestore";
import { ApiError } from "../http";
import { mapSetTemplate } from "./mappers";
import { DEFAULT_SET_TEMPLATES } from "./set-template-defaults";

/**
 * Book sets → `set_templates/{id}` (the standard book list of a class or course; the app's
 * "Selling the whole set?" starts from it and buyers see what a full set contains) and
 * `app_config/sets` (book season: when the app promotes sets on Home). Students can only read
 * both; every write happens here. The public website's /book-sets page shows the active lists
 * (cache tag "set-templates", refreshed on every change).
 */

export const SET_TEMPLATES_CACHE_TAG = "set-templates";

export interface SetTemplateInput {
  name: string;
  nameHi: string;
  variant: string;
  variantHi: string;
  subId: string;
  childId: string;
  session: string;
  notice: string;
  noticeHi: string;
  items: SetTemplateItem[];
  active: boolean;
  order: number;
}

function seasonRef() {
  return col("appConfig").doc("sets");
}

async function liveSetsFor(templateId: string): Promise<number | null> {
  try {
    // Equality filters only: Firestore merges single-field indexes.
    return await countQuery(col("listings").where("set.templateId", "==", templateId).where("status", "==", "active"));
  } catch (error) {
    console.warn("[admin] set listing count failed:", (error as Error).message);
    return null;
  }
}

function existingDefaults(existing: Set<string>) {
  return DEFAULT_SET_TEMPLATES.filter((t) => !existing.has(t.id));
}

export async function listSetTemplates(): Promise<SetTemplatesResponse> {
  return cached("set-templates:list", 30_000, async () => {
    const [snap, seasonSnap, liveSets] = await Promise.all([
      col("setTemplates").get(),
      seasonRef().get(),
      countQuery(col("listings").where("isSet", "==", true).where("status", "==", "active")).catch(() => null),
    ]);
    const counts = await Promise.all(snap.docs.map((doc) => liveSetsFor(doc.id)));
    const templates = snap.docs
      .map((doc, i) => mapSetTemplate(doc, counts[i] ?? null))
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name) || a.variant.localeCompare(b.variant));
    const s = seasonSnap.exists ? (seasonSnap.data() ?? {}) : {};
    const mode = s.mode === "on" || s.mode === "off" ? s.mode : "auto";
    const start = typeof s.start === "string" && isMonthDay(s.start) ? s.start : DEFAULT_SET_SEASON.start;
    const end = typeof s.end === "string" && isMonthDay(s.end) ? s.end : DEFAULT_SET_SEASON.end;
    const updatedAt = s.updatedAt?.toDate?.() as Date | undefined;
    return {
      templates,
      defaultsMissing: existingDefaults(new Set(snap.docs.map((d) => d.id))).length,
      season: {
        mode,
        start,
        end,
        saved: seasonSnap.exists,
        updatedAt: updatedAt ? updatedAt.toISOString() : null,
        updatedByEmail: typeof s.updatedByEmail === "string" ? s.updatedByEmail : null,
      },
      liveSets,
    };
  });
}

function cleanItems(items: SetTemplateItem[]): SetTemplateItem[] {
  const seen = new Set<string>();
  const out: SetTemplateItem[] = [];
  for (const item of items) {
    const title = item.title.trim();
    const subject = item.subject.trim();
    const key = `${title.toLowerCase()}|${subject.toLowerCase()}`;
    if (!title || seen.has(key)) continue;
    seen.add(key);
    out.push({ title, subject, core: item.core });
  }
  return out;
}

function toDocument(ctx: AuditContext, input: SetTemplateInput) {
  const category = resolveStudyCategory(input.subId, input.childId);
  if (!category) throw new ApiError("VALIDATION_ERROR", "Pick a class or course that exists in the app.");
  const items = cleanItems(input.items);
  if (items.length < 2) throw new ApiError("VALIDATION_ERROR", "A book list needs at least 2 different books.");
  return {
    name: input.name.trim(),
    nameHi: input.nameHi.trim(),
    variant: input.variant.trim(),
    variantHi: input.variantHi.trim(),
    category,
    session: input.session.trim(),
    notice: input.notice.trim(),
    noticeHi: input.noticeHi.trim(),
    items,
    active: input.active,
    order: input.order,
    updatedAt: FieldValue.serverTimestamp(),
    updatedByUid: ctx.session.uid,
    updatedByEmail: ctx.session.email,
  };
}

/** After every change: drop the portal's cached list and refresh the public page at once. */
function changed(): void {
  invalidateCache("set-templates:");
  try {
    revalidateTag(SET_TEMPLATES_CACHE_TAG, { expire: 0 });
  } catch (error) {
    console.warn("[admin] could not refresh the public book-sets page:", (error as Error).message);
  }
}

export async function createSetTemplate(ctx: AuditContext, input: SetTemplateInput): Promise<AdminSetTemplate> {
  const data = toDocument(ctx, input);
  const base = setTemplateSlug(input.name, input.variant) || "book-list";
  let id = base;
  for (let n = 2; (await col("setTemplates").doc(id).get()).exists; n++) {
    if (n > 30) throw new ApiError("CONFLICT", "Too many lists with this name. Change the name a little.");
    id = `${base}-${n}`;
  }
  const ref = col("setTemplates").doc(id);
  await ref.create({ ...data, createdAt: FieldValue.serverTimestamp() });
  await writeAuditLog(ctx, {
    action: "SET_TEMPLATE_CREATED",
    targetType: "set_template",
    targetId: id,
    metadata: { name: data.name, variant: data.variant, items: data.items.length },
  });
  changed();
  return mapSetTemplate(await ref.get(), 0);
}

export async function updateSetTemplate(
  ctx: AuditContext,
  id: string,
  patch: Partial<SetTemplateInput>,
): Promise<AdminSetTemplate> {
  const ref = col("setTemplates").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Book list not found.");
  const current = mapSetTemplate(snap);
  const before: SetTemplateInput = {
    name: current.name,
    nameHi: current.nameHi,
    variant: current.variant,
    variantHi: current.variantHi,
    subId: current.category.subId,
    childId: current.category.childId,
    session: current.session,
    notice: current.notice,
    noticeHi: current.noticeHi,
    items: current.items,
    active: current.active,
    order: current.order,
  };
  const merged: SetTemplateInput = { ...before, ...patch };
  const data = toDocument(ctx, merged);
  await ref.update(data);

  const fields = (Object.keys(patch) as Array<keyof SetTemplateInput>).filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(merged[key]),
  );
  const beforeTitles = new Set(before.items.map((i) => i.title));
  const afterTitles = new Set(data.items.map((i) => i.title));
  await writeAuditLog(ctx, {
    action: "SET_TEMPLATE_UPDATED",
    targetType: "set_template",
    targetId: id,
    metadata: {
      name: data.name,
      variant: data.variant,
      fields,
      booksAdded: [...afterTitles].filter((t) => !beforeTitles.has(t)),
      booksRemoved: [...beforeTitles].filter((t) => !afterTitles.has(t)),
      active: { before: before.active, after: merged.active },
    },
  });
  changed();
  return mapSetTemplate(await ref.get(), await liveSetsFor(id));
}

export async function deleteSetTemplate(ctx: AuditContext, id: string): Promise<void> {
  const ref = col("setTemplates").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Book list not found.");
  await ref.delete();
  // Listings made from it keep their own copy of the books; they just stop showing the list's notice.
  await writeAuditLog(ctx, {
    action: "SET_TEMPLATE_DELETED",
    targetType: "set_template",
    targetId: id,
    metadata: { name: snap.get("name") ?? null, variant: snap.get("variant") ?? null },
  });
  changed();
}

/** Adds the built-in lists that aren't in Firestore yet. Never overwrites an existing document. */
export async function addDefaultSetTemplates(ctx: AuditContext): Promise<{ added: number }> {
  const db = adminDb();
  const refs = DEFAULT_SET_TEMPLATES.map((t) => col("setTemplates").doc(t.id));
  const snaps = await db.getAll(...refs);
  const existing = new Set(snaps.filter((snap) => snap.exists).map((snap) => snap.id));
  const toAdd = existingDefaults(existing);
  if (toAdd.length > 0) {
    const batch = db.batch();
    for (const t of toAdd) {
      batch.create(col("setTemplates").doc(t.id), {
        ...toDocument(ctx, { ...t, active: true }),
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }
  await writeAuditLog(ctx, {
    action: "SET_TEMPLATES_SEEDED",
    targetType: "set_template",
    targetId: "defaults",
    metadata: { added: toAdd.length, ids: toAdd.map((t) => t.id) },
  });
  changed();
  return { added: toAdd.length };
}

export async function updateSetSeason(ctx: AuditContext, input: SetSeasonConfig): Promise<void> {
  if (!isMonthDay(input.start) || !isMonthDay(input.end)) {
    throw new ApiError("VALIDATION_ERROR", "Use dates like 02-15 (month-day).");
  }
  const before = await seasonRef().get();
  await seasonRef().set({
    mode: input.mode,
    start: input.start,
    end: input.end,
    updatedAt: FieldValue.serverTimestamp(),
    updatedByUid: ctx.session.uid,
    updatedByEmail: ctx.session.email,
  });
  await writeAuditLog(ctx, {
    action: "SET_SEASON_UPDATED",
    targetType: "app_config",
    targetId: "sets",
    metadata: {
      before: before.exists ? { mode: before.get("mode"), start: before.get("start"), end: before.get("end") } : null,
      after: input,
    },
  });
  changed();
}
