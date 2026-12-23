"use client";

import {
  ArrowLeft,
  BadgeCheck,
  BellRing,
  Eye,
  MapPin,
  Megaphone,
  Pencil,
  RotateCcw,
  ShieldOff,
  Sparkles,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import type { AdminListing, AdminListingDetail, ListingAdminAction } from "@/types/admin";
import { LISTING_CONDITIONS } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch } from "../lib/admin-fetch";
import { formatDateTime, formatInr, formatNumber, formatRelative } from "../lib/format";
import { adminLinks } from "../lib/links";
import { useCan } from "../shell/admin-session-context";
import { Badge } from "../ui/badge";
import { Button, ButtonLink } from "../ui/button";
import { ConfirmDialog, Modal } from "../ui/modal";
import { Avatar, ErrorState, FieldRow, IdText, InlineSpinner, KeyValueList, Panel, Select, Skeleton, Switch, TextArea, TextInput } from "../ui/primitives";
import { StatusBadge, listingStatusMeta } from "../ui/status";
import { useToast } from "../ui/toast";

type SimpleAction = Exclude<ListingAdminAction, "remove">;
type Dialog = SimpleAction | "remove" | "edit" | "delete" | null;

const SIMPLE_COPY: Record<SimpleAction, { title: string; description: string; confirm: string; success: string }> = {
  feature: {
    title: "Feature this listing?",
    description: "Featured listings are shown first in every student's home feed.",
    confirm: "Feature",
    success: "Listing featured",
  },
  unfeature: {
    title: "Stop featuring this listing?",
    description: "It goes back to the normal feed order.",
    confirm: "Stop featuring",
    success: "No longer featured",
  },
  restore: {
    title: "Restore this listing?",
    description: "It becomes visible to students again with the status it had before it was removed.",
    confirm: "Restore",
    success: "Listing restored",
  },
  mark_sold: {
    title: "Mark as sold?",
    description: "It leaves the feed, and the app's clean-up deletes it 7 days later.",
    confirm: "Mark sold",
    success: "Marked as sold",
  },
};

export function ListingDetailView({ id }: { id: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const canWrite = useCan("listings:write");
  const canDelete = useCan("listings:delete");
  const canNotify = useCan("notifications:send");
  const canChats = useCan("chats:read");
  const path = `/api/admin/listings/${encodeURIComponent(id)}`;
  const { data, error, isLoading, refetch } = useAdminQuery<AdminListingDetail>(path);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [photo, setPhoto] = useState(0);

  const patch = useAdminMutation((body: Record<string, unknown>) =>
    adminFetch<{ listing: AdminListing }>(path, { method: "PATCH", body }),
  );
  const remove = useAdminMutation((reason: string) =>
    adminFetch<{ deleted: { photosDeleted: number; chatsDeleted: number } }>(path, {
      method: "DELETE",
      body: { reason: reason || undefined },
    }),
  );

  if (isLoading && !data) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="aspect-[4/3]" />
        <Skeleton className="h-96" />
      </div>
    );
  }
  if (error && !data) return <ErrorState message={error.message} onRetry={refetch} />;
  if (!data) return null;

  const { listing, seller } = data;
  const images = listing.images;
  const current = images[Math.min(photo, Math.max(images.length - 1, 0))];

  const submit = async (body: Record<string, unknown>, success: string) => {
    try {
      await patch.mutate(body);
      toast({ title: success, tone: "success" });
      setDialog(null);
      refetch();
    } catch (err) {
      toast({ title: "Action failed", description: (err as Error).message, tone: "error" });
    }
  };

  return (
    <>
      <Link href={adminRoutes.listings} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
        <ArrowLeft aria-hidden="true" className="size-4" /> All listings
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Gallery */}
        <div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-card">
            {current ? (
              <Image src={current} alt={listing.title} fill unoptimized sizes="(min-width: 1024px) 45vw, 100vw" className="object-contain" />
            ) : (
              <div className="bg-dots flex h-full items-center justify-center text-sm text-subtle">No photos</div>
            )}
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-2">
              {images.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setPhoto(index)}
                  aria-label={`Photo ${index + 1}`}
                  aria-pressed={index === photo}
                  className={`relative size-16 overflow-hidden rounded-xl ring-2 transition ${index === photo ? "ring-primary" : "ring-transparent opacity-70 hover:opacity-100"}`}
                >
                  <Image src={src} alt="" fill unoptimized sizes="64px" className="object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Summary + actions */}
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusBadge meta={listingStatusMeta[listing.status]} />
              {listing.isFeatured ? (
                <Badge tone="accent">
                  <Sparkles aria-hidden="true" className="size-3" /> Featured
                </Badge>
              ) : null}
              <Badge>{listing.condition || "No condition"}</Badge>
            </div>
            <h1 className="font-display text-[1.9rem] leading-tight font-semibold tracking-[-0.02em] text-foreground">{listing.title}</h1>
            <p className="mt-2 font-display text-3xl font-semibold text-primary">{formatInr(listing.price)}</p>
            <p className="mt-2 text-sm text-muted">
              {[listing.category.main, listing.category.sub, listing.category.child].filter(Boolean).join(" › ") || "No category"}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-subtle">
              <span className="flex items-center gap-1">
                <MapPin aria-hidden="true" className="size-3.5" />
                {[listing.location.city, listing.location.state].filter(Boolean).join(", ") || "No location"}
              </span>
              <span className="flex items-center gap-1">
                <Eye aria-hidden="true" className="size-3.5" />
                {formatNumber(listing.views)} views
              </span>
              <span>Posted {formatRelative(listing.createdAt)}</span>
            </div>
          </div>

          {listing.moderation ? (
            <p className="rounded-xl border border-error/25 bg-error-soft px-4 py-3 text-sm text-error">
              Removed{listing.moderation.by ? ` by ${listing.moderation.by}` : ""}
              {listing.moderation.at ? ` on ${formatDateTime(listing.moderation.at)}` : ""}: {listing.moderation.reason ?? "no reason given"}
            </p>
          ) : null}

          {canWrite || canDelete || canNotify ? (
            <div className="flex flex-wrap gap-2">
              {canWrite && listing.status === "active" ? (
                listing.isFeatured ? (
                  <Button variant="secondary" size="sm" onClick={() => setDialog("unfeature")}>
                    <Sparkles aria-hidden="true" /> Stop featuring
                  </Button>
                ) : (
                  <Button variant="accent" size="sm" onClick={() => setDialog("feature")}>
                    <Sparkles aria-hidden="true" /> Feature
                  </Button>
                )
              ) : null}
              {canWrite ? (
                <Button variant="secondary" size="sm" onClick={() => setDialog("edit")}>
                  <Pencil aria-hidden="true" /> Edit
                </Button>
              ) : null}
              {canWrite && listing.status === "active" ? (
                <Button variant="secondary" size="sm" onClick={() => setDialog("mark_sold")}>
                  <BadgeCheck aria-hidden="true" /> Mark sold
                </Button>
              ) : null}
              {canWrite && listing.status === "removed" ? (
                <Button size="sm" onClick={() => setDialog("restore")}>
                  <RotateCcw aria-hidden="true" /> Restore
                </Button>
              ) : null}
              {canWrite && (listing.status === "active" || listing.status === "sold") ? (
                <Button variant="danger" size="sm" onClick={() => setDialog("remove")}>
                  <ShieldOff aria-hidden="true" /> Remove
                </Button>
              ) : null}
              {canNotify && listing.status === "active" ? (
                <ButtonLink href={adminLinks.notifyListing(listing.id)}>
                  <Megaphone aria-hidden="true" /> Promote by push
                </ButtonLink>
              ) : null}
              {canDelete ? (
                <Button variant="ghost" size="sm" onClick={() => setDialog("delete")} className="text-error hover:bg-error-soft hover:text-error">
                  <Trash2 aria-hidden="true" /> Delete
                </Button>
              ) : null}
            </div>
          ) : null}

          <Panel title="Description">
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">{listing.description || "No description."}</p>
          </Panel>

          {listing.set ? (
            <Panel
              title={listing.set.complete ? `Complete set · ${listing.set.count} books` : `Set of ${listing.set.count} books`}
              description={[listing.set.name || "Put together by the seller", listing.set.session ? `Session ${listing.set.session}` : ""]
                .filter(Boolean)
                .join(" · ")}
            >
              <ul className="space-y-1.5">
                {listing.set.items.map((item) => (
                  <li key={`${item.title}|${item.subject}`} className="flex items-baseline gap-2 text-sm">
                    <span aria-hidden="true" className="text-success">✓</span>
                    <span className="text-foreground">{item.title}</span>
                    {item.subject && item.subject.toLowerCase() !== item.title.toLowerCase() ? (
                      <span className="text-xs text-subtle">{item.subject}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
              {listing.set.missing.length > 0 ? (
                <>
                  <p className="mt-4 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">Not included</p>
                  <ul className="mt-1.5 space-y-1">
                    {listing.set.missing.map((item) => (
                      <li key={`${item.title}|${item.subject}`} className="text-sm text-muted line-through">
                        {item.title}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </Panel>
          ) : null}

          <Panel
            title="Seller"
            actions={
              seller && canNotify ? (
                <ButtonLink href={adminLinks.notifyUser(seller.uid)}>
                  <BellRing aria-hidden="true" /> Notify
                </ButtonLink>
              ) : null
            }
          >
            <Link href={adminLinks.user(listing.seller.uid)} className="flex items-center gap-3 rounded-xl p-1 hover:bg-surface-muted/60">
              <Avatar name={seller?.name ?? listing.seller.name} src={seller?.photoUrl} seed={listing.seller.uid} size={44} />
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  {seller?.name ?? listing.seller.name}
                  {seller?.adminDisabled ? <Badge tone="error" className="ml-2">Disabled</Badge> : null}
                </p>
                <p className="truncate text-xs text-subtle">{seller?.email ?? listing.seller.email ?? "No email"}</p>
              </div>
            </Link>
          </Panel>

          <Panel title="Details">
            <KeyValueList
              items={[
                { label: "Listing id", value: <IdText value={listing.id} /> },
                { label: "Address", value: listing.location.fullAddress || "—" },
                { label: "Created", value: formatDateTime(listing.createdAt) },
                { label: "Updated", value: formatDateTime(listing.updatedAt) },
                { label: "Sold", value: formatDateTime(listing.soldAt) },
                { label: "Deleted by seller", value: formatDateTime(listing.deletedAt) },
              ]}
            />
          </Panel>
        </div>
      </div>

      <Panel className="mt-6" title="Conversations about this listing" description={data.chats.length === 1 ? "1 buyer has chatted" : `${data.chats.length} buyers have chatted`} padding={false}>
        {data.chats.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-subtle">No chats yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.chats.map((chat) => {
              const row = (
                <div className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={chat.buyer?.name} src={chat.buyer?.photoUrl} seed={chat.buyerId} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{chat.buyer?.name ?? "Deleted user"}</p>
                    <p className="truncate text-xs text-subtle">{chat.lastMessage || "No messages"}</p>
                  </div>
                  <span className="text-xs text-subtle">{formatRelative(chat.lastMessageTime)}</span>
                </div>
              );
              return (
                <li key={chat.id}>
                  {canChats ? (
                    <Link href={adminLinks.chat(chat.id)} className="block hover:bg-surface-muted/60">
                      {row}
                    </Link>
                  ) : (
                    row
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {dialog && dialog in SIMPLE_COPY ? (
        <ConfirmDialog
          open
          onClose={() => setDialog(null)}
          onConfirm={(reason) =>
            submit({ action: dialog, reason: reason || undefined }, SIMPLE_COPY[dialog as SimpleAction].success)
          }
          title={SIMPLE_COPY[dialog as SimpleAction].title}
          description={SIMPLE_COPY[dialog as SimpleAction].description}
          confirmLabel={SIMPLE_COPY[dialog as SimpleAction].confirm}
          isPending={patch.isPending}
          withReason={dialog === "mark_sold" || dialog === "restore"}
        />
      ) : null}
      <RemoveDialog
        open={dialog === "remove"}
        onClose={() => setDialog(null)}
        isPending={patch.isPending}
        onConfirm={(reason, notifySeller) => submit({ action: "remove", reason, notifySeller }, "Listing removed")}
      />
      {dialog === "edit" ? (
        <EditDialog listing={listing} onClose={() => setDialog(null)} isPending={patch.isPending} onSave={(changes) => submit({ action: "edit", changes }, "Listing updated")} />
      ) : null}
      <ConfirmDialog
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        onConfirm={async (reason) => {
          try {
            const result = await remove.mutate(reason);
            toast({
              title: "Listing deleted",
              description: `${result.deleted.photosDeleted} photos and ${result.deleted.chatsDeleted} chats removed.`,
              tone: "success",
            });
            router.replace(adminRoutes.listings);
          } catch (err) {
            toast({ title: "Delete failed", description: (err as Error).message, tone: "error" });
          }
        }}
        title="Delete this listing permanently?"
        description="Deletes the listing, its photos and every chat about it, including messages. Use “Remove” to just hide it."
        confirmLabel="Delete permanently"
        destructive
        isPending={remove.isPending}
        withReason
        typeToConfirm="DELETE"
      />
    </>
  );
}

function RemoveDialog({
  open,
  onClose,
  onConfirm,
  isPending,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string, notifySeller: boolean) => void;
  isPending: boolean;
}) {
  const [notify, setNotify] = useState(true);
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={(reason) => onConfirm(reason, notify)}
      title="Remove this listing?"
      description="It disappears from the feed, search and wishlists in the app. The seller still sees it in My Ads. You can restore it later."
      confirmLabel="Remove listing"
      destructive
      isPending={isPending}
      withReason
      reasonRequired
      reasonLabel="Reason (shown to the seller if notified)"
    >
      <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm text-foreground">
        Tell the seller (in-app notification and push)
        <Switch checked={notify} onChange={setNotify} label="Notify seller" />
      </label>
    </ConfirmDialog>
  );
}

function EditDialog({
  listing,
  onClose,
  onSave,
  isPending,
}: {
  listing: AdminListing;
  onClose: () => void;
  onSave: (changes: Record<string, unknown>) => void;
  isPending: boolean;
}) {
  const titleId = useId();
  const priceId = useId();
  const conditionId = useId();
  const descriptionId = useId();
  const [title, setTitle] = useState(listing.title);
  const [price, setPrice] = useState(String(listing.price));
  const [condition, setCondition] = useState(listing.condition);
  const [description, setDescription] = useState(listing.description);

  const changes: Record<string, unknown> = {};
  if (title.trim() !== listing.title) changes.title = title.trim();
  if (Number(price) !== listing.price) changes.price = Number(price);
  if (condition !== listing.condition) changes.condition = condition;
  if (description.trim() !== listing.description.trim()) changes.description = description.trim();
  const priceValid = /^\d+$/.test(price) && Number(price) >= 1 && Number(price) <= 100_000;
  const valid = title.trim().length >= 5 && description.trim().length >= 10 && priceValid;

  return (
    <Modal
      open
      onClose={isPending ? () => undefined : onClose}
      title="Edit listing"
      description="Corrections only. Every change is saved in the audit log with the old values."
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => onSave(changes)} disabled={isPending || !valid || Object.keys(changes).length === 0}>
            {isPending ? <InlineSpinner /> : null}
            Save changes
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <FieldRow label="Title" htmlFor={titleId} hint="5–120 characters">
          <TextInput id={titleId} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        </FieldRow>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldRow label="Price (₹)" htmlFor={priceId} hint="Whole rupees, 1 to 1,00,000">
            <TextInput id={priceId} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} />
          </FieldRow>
          <FieldRow label="Condition" htmlFor={conditionId}>
            <Select id={conditionId} value={condition} onChange={(e) => setCondition(e.target.value)} className="w-full">
              {LISTING_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </FieldRow>
        </div>
        <FieldRow label="Description" htmlFor={descriptionId} hint="At least 10 characters">
          <TextArea id={descriptionId} value={description} maxLength={2000} rows={6} onChange={(e) => setDescription(e.target.value)} />
        </FieldRow>
      </div>
    </Modal>
  );
}
