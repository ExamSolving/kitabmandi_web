import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getFirebaseAdminCredentials } from "@/lib/env.server";
import { adminDb } from "@/lib/firebase/admin";
import { resolveStudyCategory } from "@/lib/study";
import { DEFAULT_SET_TEMPLATES } from "@/server/admin/data/set-template-defaults";
import type { SetTemplateItem, SetTemplateRecord } from "@/types/sets";
import type { StudyCategory } from "@/types/study";

/**
 * The public book lists (/book-sets): active entries of the same `set_templates` collection the
 * app reads, managed on the portal's Book sets page. Cached ("hours") and tagged
 * "set-templates", so a change in the portal shows up on the next visit.
 *
 * Until the portal has added any lists (or without Firebase Admin credentials, e.g. local builds),
 * the built-in CBSE lists are shown instead, so the page is never empty.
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

function items(raw: unknown): SetTemplateItem[] {
  if (!Array.isArray(raw)) return [];
  const out: SetTemplateItem[] = [];
  for (const entry of raw) {
    const r = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const title = text(r.title);
    if (title) out.push({ title, subject: text(r.subject), core: r.core !== false });
    if (out.length >= 40) break;
  }
  return out;
}

function sortTemplates(list: SetTemplateRecord[]): SetTemplateRecord[] {
  return list.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name) || a.variant.localeCompare(b.variant));
}

function builtIn(): SetTemplateRecord[] {
  return sortTemplates(
    DEFAULT_SET_TEMPLATES.flatMap((t) => {
      const cat = resolveStudyCategory(t.subId, t.childId);
      if (!cat) return [];
      return [
        {
          id: t.id,
          name: t.name,
          nameHi: t.nameHi,
          variant: t.variant,
          variantHi: t.variantHi,
          category: cat,
          session: t.session,
          notice: t.notice,
          noticeHi: t.noticeHi,
          items: t.items,
          order: t.order,
        },
      ];
    }),
  );
}

export async function getPublicSetTemplates(): Promise<SetTemplateRecord[]> {
  "use cache";
  cacheTag("set-templates");
  cacheLife("hours");

  if (!firestoreConfigured()) return builtIn();
  try {
    const snap = await Promise.race([
      adminDb().collection("set_templates").where("active", "==", true).get(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timed out")), READ_TIMEOUT_MS)),
    ]);
    if (snap.empty) return builtIn();
    const list: SetTemplateRecord[] = [];
    for (const doc of snap.docs) {
      const d = doc.data();
      const name = text(d.name);
      const books = items(d.items);
      if (!name || books.length < 2) continue;
      list.push({
        id: doc.id,
        name,
        nameHi: text(d.nameHi),
        variant: text(d.variant),
        variantHi: text(d.variantHi),
        category: category(d.category),
        session: text(d.session),
        notice: text(d.notice),
        noticeHi: text(d.noticeHi),
        items: books,
        order: typeof d.order === "number" ? d.order : 0,
      });
    }
    return sortTemplates(list);
  } catch (error) {
    console.warn("[book-sets] could not load the book lists:", (error as Error).message);
    return builtIn();
  }
}
