import "server-only";

import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import type { FaqCategory, FaqItem } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { faqCategoriesCol } from "../firestore";
import { ApiError } from "../http";
import { mapFaqItem } from "./mappers";

/**
 * Help Centre FAQs exactly where the app reads them: help_support/faq/categories/{category}/items.
 * The category's document id is its display name in the app.
 */
export async function listFaqs(): Promise<FaqCategory[]> {
  const categories = await faqCategoriesCol().get();
  const result = await Promise.all(
    categories.docs.map(async (category) => {
      const items = await category.ref.collection("items").get();
      return {
        id: category.id,
        items: items.docs
          .map((doc) => mapFaqItem(doc, category.id))
          .sort((a, b) => a.order - b.order || a.question.localeCompare(b.question)),
      };
    }),
  );
  return result.sort((a, b) => a.id.localeCompare(b.id));
}

export async function createFaqCategory(ctx: AuditContext, name: string): Promise<FaqCategory> {
  if (name.includes("/")) throw new ApiError("VALIDATION_ERROR", "A category name cannot contain “/”.");
  const ref = faqCategoriesCol().doc(name);
  if ((await ref.get()).exists) throw new ApiError("CONFLICT", "A category with this name already exists.");
  // The category needs a real document, or the app's collection read would not list it.
  await ref.set({ name, createdAt: FieldValue.serverTimestamp() });
  await writeAuditLog(ctx, { action: "FAQ_CREATED", targetType: "faq_category", targetId: name });
  return { id: name, items: [] };
}

export async function createFaqItem(
  ctx: AuditContext,
  input: { categoryId: string; question: string; answer: string; order: number },
): Promise<FaqItem> {
  const category = faqCategoriesCol().doc(input.categoryId);
  if (!(await category.get()).exists) throw new ApiError("NOT_FOUND", "Category not found.");
  const ref = category.collection("items").doc();
  await ref.set({
    question: input.question,
    answer: input.answer,
    order: input.order,
    createdAt: FieldValue.serverTimestamp(),
  });
  await writeAuditLog(ctx, {
    action: "FAQ_CREATED",
    targetType: "faq",
    targetId: `${input.categoryId}/${ref.id}`,
    metadata: { question: input.question },
  });
  return mapFaqItem(await ref.get(), input.categoryId);
}

export async function updateFaqItem(
  ctx: AuditContext,
  categoryId: string,
  itemId: string,
  changes: { question?: string; answer?: string; order?: number },
): Promise<FaqItem> {
  const ref = faqCategoriesCol().doc(categoryId).collection("items").doc(itemId);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Question not found.");
  const update: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() };
  if (changes.question !== undefined) {
    update.question = changes.question;
    update.uestion = FieldValue.delete();
  }
  if (changes.answer !== undefined) {
    update.answer = changes.answer;
    update.nswer = FieldValue.delete();
  }
  if (changes.order !== undefined) update.order = changes.order;
  await ref.update(update);
  await writeAuditLog(ctx, {
    action: "FAQ_UPDATED",
    targetType: "faq",
    targetId: `${categoryId}/${itemId}`,
    metadata: { fields: Object.keys(changes) },
  });
  return mapFaqItem(await ref.get(), categoryId);
}

export async function deleteFaqItem(ctx: AuditContext, categoryId: string, itemId: string): Promise<void> {
  const ref = faqCategoriesCol().doc(categoryId).collection("items").doc(itemId);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Question not found.");
  await ref.delete();
  await writeAuditLog(ctx, {
    action: "FAQ_DELETED",
    targetType: "faq",
    targetId: `${categoryId}/${itemId}`,
    metadata: { question: mapFaqItem(snap, categoryId).question },
  });
}

export async function deleteFaqCategory(ctx: AuditContext, categoryId: string): Promise<void> {
  const ref = faqCategoriesCol().doc(categoryId);
  const items = await ref.collection("items").count().get();
  await adminDb().recursiveDelete(ref);
  await writeAuditLog(ctx, {
    action: "FAQ_CATEGORY_DELETED",
    targetType: "faq_category",
    targetId: categoryId,
    metadata: { itemsDeleted: items.data().count },
  });
}
