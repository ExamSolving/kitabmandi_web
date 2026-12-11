import "server-only";

import type { QueryDocumentSnapshot } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import type { AdminChat, AdminChatDetail, Page } from "@/types/admin";

import { writeAuditLog, type AuditContext } from "../audit";
import { col, getManyByIds, paginate, SUBCOLLECTIONS } from "../firestore";
import { ApiError } from "../http";
import { deleteFilesByPrefix } from "../storage";
import { mapChat, mapListing, mapMessage } from "./mappers";

const MESSAGE_LIMIT = 300;

async function withPeople(docs: QueryDocumentSnapshot[]): Promise<AdminChat[]> {
  const ids = docs.flatMap((doc) => [doc.get("buyerId"), doc.get("sellerId")]).filter(Boolean) as string[];
  const people = await getManyByIds(col("users"), ids);
  return docs.map((doc) => mapChat(doc, people));
}

function byLastMessage(a: AdminChat, b: AdminChat): number {
  return (b.lastMessageTime ?? "").localeCompare(a.lastMessageTime ?? "");
}

/**
 * Conversations, most recent first. `q` is a chat id (listingId_buyerId), a listing id, or a
 * user uid. Only metadata is listed here; reading messages is a separate, audited request.
 */
export async function listChats(params: { q?: string; pageSize: number; cursor?: string }): Promise<Page<AdminChat>> {
  const q = params.q?.trim() ?? "";
  if (q) {
    const [byId, byListing, byUser] = await Promise.all([
      col("chats").doc(q).get(),
      col("chats").where("listingId", "==", q).limit(100).get(),
      col("chats").where("participants", "array-contains", q).limit(100).get(),
    ]);
    const docs = new Map<string, QueryDocumentSnapshot>();
    if (byId.exists) docs.set(byId.id, byId as QueryDocumentSnapshot);
    for (const doc of [...byListing.docs, ...byUser.docs]) docs.set(doc.id, doc);
    const items = (await withPeople([...docs.values()])).sort(byLastMessage);
    return { items, nextCursor: null, pageSize: params.pageSize };
  }

  const page = await paginate(
    col("chats"),
    {
      orderField: "lastMessageTime",
      direction: "desc",
      pageSize: params.pageSize,
      cursor: params.cursor,
      orderValueOf: (doc) => doc.get("lastMessageTime"),
    },
    (doc) => doc,
  );
  return { ...page, items: await withPeople(page.items) };
}

/** Opens a conversation. Every opening is written to the audit log (CHAT_VIEWED). */
export async function getChatDetail(ctx: AuditContext, id: string): Promise<AdminChatDetail | null> {
  const ref = col("chats").doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;

  const [chat] = await withPeople([snap as QueryDocumentSnapshot]);
  if (!chat) return null;
  const [listingSnap, messagesSnap] = await Promise.all([
    chat.listingId ? col("listings").doc(chat.listingId).get() : Promise.resolve(null),
    ref.collection(SUBCOLLECTIONS.messages).orderBy("timestamp", "desc").limit(MESSAGE_LIMIT + 1).get(),
  ]);
  const truncated = messagesSnap.size > MESSAGE_LIMIT;
  const messages = messagesSnap.docs.slice(0, MESSAGE_LIMIT).map(mapMessage).reverse();

  await writeAuditLog(ctx, {
    action: "CHAT_VIEWED",
    targetType: "chat",
    targetId: id,
    metadata: { listingId: chat.listingId, buyerId: chat.buyerId, sellerId: chat.sellerId },
  });

  return {
    chat,
    listing: listingSnap?.exists ? mapListing(listingSnap) : null,
    messages,
    truncated,
  };
}

/** Deletes a conversation with all its messages and photos. */
export async function deleteChat(ctx: AuditContext, id: string, reason: string | null): Promise<void> {
  const ref = col("chats").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError("NOT_FOUND", "Conversation not found.");
  await deleteFilesByPrefix(`chats/${id}/`);
  await adminDb().recursiveDelete(ref);
  await writeAuditLog(ctx, {
    action: "CHAT_DELETED",
    targetType: "chat",
    targetId: id,
    metadata: { reason, listingId: snap.get("listingId") ?? null, participants: snap.get("participants") ?? [] },
  });
}
