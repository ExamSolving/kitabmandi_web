"use client";

import { ArrowLeft, BellRing, Flag, KeyRound, LogOut, RotateCcw, ShieldCheck, ShieldOff, Trash2, UserCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { adminRoutes } from "@/config/admin-navigation";
import { TRACK_LABELS, studyCategoryLabel } from "@/lib/study";
import type { AdminUser, AdminUserDetail, UserAdminAction, UserPresence } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { useNow, useUserPresence } from "../hooks/use-user-presence";
import { adminFetch } from "../lib/admin-fetch";
import { formatDate, formatDateTime, formatExamDays, formatInr, formatRelative } from "../lib/format";
import { adminLinks } from "../lib/links";
import { useCan } from "../shell/admin-session-context";
import { Badge } from "../ui/badge";
import { Button, ButtonLink } from "../ui/button";
import { LastActive } from "../ui/last-active";
import { ConfirmDialog } from "../ui/modal";
import { Avatar, ErrorState, IdText, KeyValueList, ListingThumb, Panel, Skeleton } from "../ui/primitives";
import { StatusBadge, listingStatusMeta, ticketStatusMeta } from "../ui/status";
import { useToast } from "../ui/toast";

type Dialog = UserAdminAction | "delete" | null;

const ACTION_COPY: Record<UserAdminAction, { title: string; description: string; confirm: string; success: string }> = {
  disable: {
    title: "Disable this account?",
    description:
      "They are signed out on every device and cannot sign in again. Their live listings are hidden and they stop receiving notifications. You can enable the account later.",
    confirm: "Disable account",
    success: "Account disabled",
  },
  enable: {
    title: "Enable this account?",
    description: "They can sign in again, and the listings hidden when the account was disabled go live again.",
    confirm: "Enable account",
    success: "Account enabled",
  },
  revoke_sessions: {
    title: "Sign out everywhere?",
    description: "The app signs them out on every device within about an hour. They can sign in again.",
    confirm: "Sign out everywhere",
    success: "Sessions revoked",
  },
  reset_cooldown: {
    title: "Reset the weekly listing limit?",
    description: "They can post a new listing right away instead of waiting for the 7 days to pass.",
    confirm: "Reset limit",
    success: "Listing limit reset",
  },
};

export function UserDetailView({ uid }: { uid: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const canWrite = useCan("users:write");
  const canDelete = useCan("users:delete");
  const canNotify = useCan("notifications:send");
  const canReports = useCan("reports:read");
  const canChats = useCan("chats:read");
  const { data, error, isLoading, refetch } = useAdminQuery<AdminUserDetail>(`/api/admin/users/${encodeURIComponent(uid)}`);
  const [dialog, setDialog] = useState<Dialog>(null);
  // Live "last active": polled every 30 s while this page is open.
  const presenceUids = useMemo(() => [uid], [uid]);
  const live = useUserPresence(presenceUids);
  const now = useNow() + live.clockOffsetMs;

  const action = useAdminMutation(async (input: { action: UserAdminAction; reason: string }) =>
    adminFetch<{ user: AdminUser }>(`/api/admin/users/${encodeURIComponent(uid)}`, {
      method: "PATCH",
      body: { action: input.action, reason: input.reason || undefined },
    }),
  );
  const remove = useAdminMutation(async (reason: string) =>
    adminFetch<{ deleted: Record<string, number> }>(`/api/admin/users/${encodeURIComponent(uid)}`, {
      method: "DELETE",
      body: { confirm: "DELETE", reason: reason || undefined },
    }),
  );

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (error && !data) return <ErrorState message={error.message} onRetry={refetch} />;
  if (!data) return null;

  const { user, auth } = data;
  const isStaff = Boolean(auth?.role);
  const presence: UserPresence = live.users[user.uid] ?? {
    lastSeen: user.lastSeen,
    appOpen: user.appOpen,
    isOnline: user.isOnline,
  };

  const run = async (kind: UserAdminAction, reason: string) => {
    try {
      await action.mutate({ action: kind, reason });
      toast({ title: ACTION_COPY[kind].success, tone: "success" });
      setDialog(null);
      refetch();
    } catch (err) {
      toast({ title: "Action failed", description: (err as Error).message, tone: "error" });
    }
  };

  return (
    <>
      <Link href={adminRoutes.users} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary">
        <ArrowLeft aria-hidden="true" className="size-4" /> All users
      </Link>

      <section className="mb-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
        <div aria-hidden="true" className="awning h-3 [--awning-stripe:16px]" />
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={user.name} src={user.photoUrl} seed={user.uid} size={64} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground">{user.name}</h1>
                {user.adminDisabled ? <Badge tone="error" dot>Disabled</Badge> : <Badge tone="success" dot>Enabled</Badge>}
                {isStaff ? (
                  <Badge tone="primary">
                    <ShieldCheck aria-hidden="true" className="size-3" /> Staff · {auth?.role}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-1 truncate text-sm text-muted">
                {user.email ?? "No email"} {user.phone ? `· ${user.phone}` : ""}
              </p>
              <p className="mt-1 text-xs text-subtle">
                Joined {formatDate(user.createdAt)} · <IdText value={user.uid} />
              </p>
              <div className="mt-2">
                <LastActive presence={presence} now={now} compact />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canNotify ? (
              <ButtonLink href={adminLinks.notifyUser(user.uid)}>
                <BellRing aria-hidden="true" /> Notify
              </ButtonLink>
            ) : null}
            {canReports ? (
              <ButtonLink href={adminLinks.reportsAgainst(user.uid)}>
                <Flag aria-hidden="true" /> Reports
              </ButtonLink>
            ) : null}
            {canWrite && user.nextListingAllowedAt ? (
              <Button variant="secondary" size="sm" onClick={() => setDialog("reset_cooldown")}>
                <RotateCcw aria-hidden="true" /> Reset listing limit
              </Button>
            ) : null}
            {canWrite && !isStaff ? (
              <>
                <Button variant="secondary" size="sm" onClick={() => setDialog("revoke_sessions")}>
                  <LogOut aria-hidden="true" /> Sign out everywhere
                </Button>
                {user.adminDisabled ? (
                  <Button size="sm" onClick={() => setDialog("enable")}>
                    <UserCheck aria-hidden="true" /> Enable
                  </Button>
                ) : (
                  <Button variant="danger" size="sm" onClick={() => setDialog("disable")}>
                    <ShieldOff aria-hidden="true" /> Disable
                  </Button>
                )}
              </>
            ) : null}
            {canDelete && !isStaff ? (
              <Button variant="ghost" size="sm" onClick={() => setDialog("delete")} className="text-error hover:bg-error-soft hover:text-error">
                <Trash2 aria-hidden="true" /> Delete
              </Button>
            ) : null}
          </div>
        </div>
        {user.adminDisabled && user.moderationReason ? (
          <p className="border-t border-border bg-error-soft px-5 py-2.5 text-xs text-error">Disabled: {user.moderationReason}</p>
        ) : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel
            title="Listings"
            description={`${data.listingCounts.active} live · ${data.listingCounts.sold} sold · ${data.listingCounts.removed} removed · ${data.listingCounts.deleted} deleted`}
            padding={false}
          >
            {data.listings.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-subtle">No listings.</p>
            ) : (
              <ul className="divide-y divide-border">
                {data.listings.map((listing) => (
                  <li key={listing.id}>
                    <Link href={adminLinks.listing(listing.id)} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted/60">
                      <ListingThumb src={listing.images[0]} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{listing.title}</p>
                        <p className="truncate text-xs text-subtle">
                          {formatInr(listing.price)} · {listing.category.main || "No category"} · {formatDate(listing.createdAt)}
                        </p>
                      </div>
                      {listing.isFeatured ? <Badge tone="accent">Featured</Badge> : null}
                      <StatusBadge meta={listingStatusMeta[listing.status]} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Book requests"
            description={`${data.requests.filter((r) => r.status === "active").length} open · ${data.requests.filter((r) => r.status === "fulfilled").length} found`}
            padding={false}
          >
            {data.requests.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-subtle">No book requests.</p>
            ) : (
              <ul className="divide-y divide-border">
                {data.requests.slice(0, 10).map((request) => (
                  <li key={request.id}>
                    <Link href={adminLinks.request(request.id)} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted/60">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{request.title}</p>
                        <p className="truncate text-xs text-subtle">
                          {request.offerCount} {request.offerCount === 1 ? "offer" : "offers"} · {formatDate(request.createdAt)}
                        </p>
                      </div>
                      <Badge
                        tone={
                          request.status === "active"
                            ? "success"
                            : request.status === "fulfilled"
                              ? "primary"
                              : request.status === "removed"
                                ? "error"
                                : "neutral"
                        }
                      >
                        {request.status === "active" ? "Open" : request.status === "fulfilled" ? "Found" : request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Conversations" description={`${data.chats.length} ${data.chats.length === 1 ? "chat" : "chats"} as buyer or seller`} padding={false}>
            {data.chats.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-subtle">No chats.</p>
            ) : (
              <ul className="divide-y divide-border">
                {data.chats.map((chat) => {
                  const asSeller = chat.sellerId === user.uid;
                  const other = asSeller ? chat.buyer : chat.seller;
                  const row = (
                    <div className="flex items-center gap-3 px-5 py-3">
                      <Avatar name={other?.name} src={other?.photoUrl} seed={other?.uid} size={32} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {other?.name ?? "Deleted user"} <span className="font-normal text-subtle">· {chat.listingTitle}</span>
                        </p>
                        <p className="truncate text-xs text-subtle">{chat.lastMessage || "No messages"}</p>
                      </div>
                      <Badge tone={asSeller ? "accent" : "info"}>{asSeller ? "Selling" : "Buying"}</Badge>
                      <span className="hidden text-xs text-subtle sm:inline">{formatRelative(chat.lastMessageTime)}</span>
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
        </div>

        <div className="space-y-6">
          <Panel title="Profile">
            <KeyValueList
              columns={1}
              items={[
                { label: "Sign-in method", value: <span className="capitalize">{user.provider ?? "—"}</span> },
                { label: "Device", value: <span className="capitalize">{user.platform ?? "—"}</span> },
                { label: "Push notifications", value: user.pushEnabled ? "Enabled" : "No token (off or never opened)" },
                { label: "Location shared", value: user.hasLocation ? "Yes" : "No" },
                { label: "Last active", value: <LastActive presence={presence} now={now} /> },
                {
                  label: "Next listing allowed",
                  value: user.nextListingAllowedAt ? formatDateTime(user.nextListingAllowedAt) : "Now",
                },
              ]}
            />
          </Panel>
          <Panel title="Studies" description="My Class / My Exam, as set in the app.">
            {user.study ? (
              <KeyValueList
                columns={1}
                items={[
                  { label: "Studies", value: TRACK_LABELS[user.study.track] },
                  {
                    label: user.study.track === "school" ? "Board & class" : user.study.track === "college" ? "Course" : "Exam",
                    value: studyCategoryLabel(user.study.focus),
                  },
                  {
                    label: "Exam countdowns",
                    value:
                      data.studyExams.length === 0 ? (
                        "None"
                      ) : (
                        <ul className="space-y-1.5">
                          {data.studyExams.map((exam) => (
                            <li key={exam.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span>{exam.name}</span>
                              <span className="text-xs text-subtle">{formatExamDays(exam.date, exam.endDate)}</span>
                              {exam.tentative ? <Badge tone="warning">Tentative</Badge> : null}
                            </li>
                          ))}
                        </ul>
                      ),
                  },
                  { label: "Updated", value: formatDateTime(user.study.updatedAt) },
                ]}
              />
            ) : (
              <p className="text-sm text-subtle">Not set up in the app yet.</p>
            )}
          </Panel>
          <Panel title="Firebase account">
            {auth ? (
              <KeyValueList
                columns={1}
                items={[
                  { label: "Email verified", value: auth.emailVerified ? "Yes" : "No" },
                  { label: "Providers", value: auth.providers.join(", ") || "—" },
                  { label: "Created", value: formatDateTime(auth.creationTime) },
                  { label: "Last sign-in", value: formatDateTime(auth.lastSignInTime) },
                  { label: "Sign-in blocked", value: auth.disabled ? "Yes" : "No" },
                ]}
              />
            ) : (
              <p className="text-sm text-subtle">No Firebase Auth account found for this profile.</p>
            )}
          </Panel>
          <Panel title="Support tickets" padding={false}>
            {data.tickets.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-subtle">No tickets.</p>
            ) : (
              <ul className="divide-y divide-border">
                {data.tickets.map((ticket) => (
                  <li key={ticket.id}>
                    <Link
                      href={`${adminRoutes.tickets}?open=${encodeURIComponent(ticket.id)}`}
                      className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted/60"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{ticket.title}</p>
                        <p className="text-xs text-subtle">{formatDate(ticket.createdAt)}</p>
                      </div>
                      <StatusBadge meta={ticketStatusMeta[ticket.status]} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {dialog && dialog !== "delete" ? (
        <ConfirmDialog
          open
          onClose={() => setDialog(null)}
          onConfirm={(reason) => run(dialog, reason)}
          title={ACTION_COPY[dialog].title}
          description={ACTION_COPY[dialog].description}
          confirmLabel={ACTION_COPY[dialog].confirm}
          destructive={dialog === "disable"}
          isPending={action.isPending}
          withReason={dialog === "disable" || dialog === "revoke_sessions"}
          reasonRequired={dialog === "disable"}
        />
      ) : null}
      <ConfirmDialog
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        onConfirm={async (reason) => {
          try {
            const result = await remove.mutate(reason);
            toast({
              title: "User deleted",
              description: `${result.deleted.listings ?? 0} listings and ${result.deleted.chats ?? 0} chats were removed.`,
              tone: "success",
            });
            router.replace(adminRoutes.users);
          } catch (err) {
            toast({ title: "Delete failed", description: (err as Error).message, tone: "error" });
          }
        }}
        title="Delete this user permanently?"
        description="Deletes their Firebase account, profile, listings with photos, every chat they are in, their tickets, wishlist and notifications. This cannot be undone."
        confirmLabel="Delete permanently"
        destructive
        isPending={remove.isPending}
        withReason
        typeToConfirm="DELETE"
      >
        <p className="flex items-start gap-2 rounded-xl bg-error-soft px-3.5 py-2.5 text-xs leading-relaxed text-error">
          <KeyRound aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          Prefer “Disable” for misuse: it is reversible and keeps the evidence.
        </p>
      </ConfirmDialog>
    </>
  );
}
