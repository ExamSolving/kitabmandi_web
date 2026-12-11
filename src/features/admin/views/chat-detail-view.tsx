"use client";

import { ArrowLeft, ImageOff, ShieldAlert, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import { cn } from "@/lib/cn";
import type { AdminChatDetail } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch } from "../lib/admin-fetch";
import { formatDate, formatInr, formatTime } from "../lib/format";
import { adminLinks } from "../lib/links";
import { useCan } from "../shell/admin-session-context";
import { Button } from "../ui/button";
import { ConfirmDialog } from "../ui/modal";
import { Avatar, ErrorState, ListingThumb, Panel, Skeleton } from "../ui/primitives";
import { StatusBadge, listingStatusMeta } from "../ui/status";
import { useToast } from "../ui/toast";

export function ChatDetailView({ id }: { id: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const canDelete = useCan("chats:write");
  const path = `/api/admin/chats/${encodeURIComponent(id)}`;
  const { data, error, isLoading, refetch } = useAdminQuery<AdminChatDetail>(path);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const remove = useAdminMutation((reason: string) => adminFetch(path, { method: "DELETE", body: { reason: reason || undefined } }));
  const transcriptRef = useRef<HTMLDivElement>(null);
  const messageCount = data?.messages.length ?? 0;
  // Open the transcript at the newest message, like the app does.
  useEffect(() => {
    const node = transcriptRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messageCount]);

  if (isLoading && !data) return <Skeleton className="h-[480px]" />;
  if (error && !data) return <ErrorState message={error.message} onRetry={refetch} />;
  if (!data) return null;

  const { chat, listing, messages } = data;
  // A date chip before the first message of each day.
  const days = messages.map((message) => formatDate(message.timestamp));

  return (
    <>
      <Link href={adminRoutes.chats} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
        <ArrowLeft aria-hidden="true" className="size-4" /> All chats
      </Link>

      <p className="mb-5 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-xs leading-relaxed text-warning">
        <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        This is a private conversation between two students. Your viewing was recorded in the audit log.
      </p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          <header className="flex items-center gap-3 border-b border-border px-5 py-4">
            <ListingThumb src={chat.listingImage} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-semibold text-foreground">{chat.listingTitle}</p>
              <p className="text-xs text-subtle">
                {chat.buyer?.name ?? "Deleted user"} ↔ {chat.seller?.name ?? "Deleted user"}
              </p>
            </div>
            {canDelete ? (
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)} className="text-error hover:bg-error-soft hover:text-error">
                <Trash2 aria-hidden="true" /> Delete chat
              </Button>
            ) : null}
          </header>
          <div ref={transcriptRef} className="bg-dots max-h-[68vh] overflow-y-auto px-4 py-5 sm:px-6">
            {data.truncated ? (
              <p className="mb-4 text-center text-[11px] text-subtle">Showing the latest {messages.length} messages.</p>
            ) : null}
            {messages.length === 0 ? <p className="py-10 text-center text-sm text-subtle">No messages.</p> : null}
            <ol className="space-y-2">
              {messages.map((message, index) => {
                const fromSeller = message.senderId === chat.sellerId;
                const day = days[index] ?? "";
                const showDay = index === 0 || day !== days[index - 1];
                return (
                  <li key={message.id}>
                    {showDay ? (
                      <p className="my-3 text-center">
                        <span className="rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-subtle shadow-card">{day}</span>
                      </p>
                    ) : null}
                    <div className={cn("flex", fromSeller ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-card",
                          fromSeller ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-surface text-foreground ring-1 ring-border",
                        )}
                      >
                        {message.type === "image" ? (
                          message.imageExpired || !message.imageUrl ? (
                            <span className="flex items-center gap-1.5 text-xs opacity-80">
                              <ImageOff aria-hidden="true" className="size-4" /> Photo expired (deleted after 7 days)
                            </span>
                          ) : (
                            <a href={message.imageUrl} target="_blank" rel="noopener noreferrer" className="block">
                              <Image src={message.imageUrl} alt="Photo sent in chat" width={240} height={240} unoptimized className="h-auto max-h-60 w-60 rounded-xl object-cover" />
                            </a>
                          )
                        ) : null}
                        {message.type === "text" || (message.message && message.message !== "📷 Photo") ? (
                          <p className="leading-relaxed break-words whitespace-pre-wrap">{message.message}</p>
                        ) : null}
                        <p className={cn("mt-0.5 text-right text-[10px]", fromSeller ? "text-primary-foreground/70" : "text-subtle")}>
                          {formatTime(message.timestamp)} {message.isSeen ? "· seen" : ""}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <div className="space-y-6">
          <Panel title="People">
            <ul className="space-y-3">
              {[
                { label: "Buyer", person: chat.buyer, uid: chat.buyerId },
                { label: "Seller", person: chat.seller, uid: chat.sellerId },
              ].map(({ label, person, uid }) => (
                <li key={label}>
                  <Link href={adminLinks.user(uid)} className="flex items-center gap-3 rounded-xl p-1 hover:bg-surface-muted/60">
                    <Avatar name={person?.name} src={person?.photoUrl} seed={uid} size={36} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{person?.name ?? "Deleted user"}</p>
                      <p className="text-xs text-subtle">{label}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          {listing ? (
            <Panel title="Listing">
              <Link href={adminLinks.listing(listing.id)} className="flex items-center gap-3 rounded-xl p-1 hover:bg-surface-muted/60">
                <ListingThumb src={listing.images[0]} size={40} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{listing.title}</p>
                  <p className="text-xs text-subtle">{formatInr(listing.price)}</p>
                </div>
              </Link>
              <div className="mt-3">
                <StatusBadge meta={listingStatusMeta[listing.status]} />
              </div>
            </Panel>
          ) : (
            <Panel title="Listing">
              <p className="text-sm text-subtle">The listing no longer exists.</p>
            </Panel>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={async (reason) => {
          try {
            await remove.mutate(reason);
            toast({ title: "Conversation deleted", tone: "success" });
            router.replace(adminRoutes.chats);
          } catch (err) {
            toast({ title: "Delete failed", description: (err as Error).message, tone: "error" });
          }
        }}
        title="Delete this conversation?"
        description="Deletes the chat with every message and photo for both students. This cannot be undone."
        confirmLabel="Delete conversation"
        destructive
        isPending={remove.isPending}
        withReason
        reasonRequired
      />
    </>
  );
}
