"use client";

import { BellRing, CalendarClock, GraduationCap, Send, Smartphone, Users } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useCallback, useId, useState } from "react";

import markImage from "@/assets/brand/kitabmandi-mark.png";
import { STUDY_TAXONOMY } from "@/config/study-taxonomy";
import { cn } from "@/lib/cn";
import { examPhase, todayIso } from "@/lib/study";
import type {
  AudienceSize,
  BroadcastAudience,
  BroadcastRecord,
  BroadcastResult,
  DashboardStats,
  ExamsResponse,
} from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { usePagedQuery } from "../hooks/use-paged-query";
import { adminFetch, qs } from "../lib/admin-fetch";
import { formatDateTime, formatExamDays, formatNumber, truncate } from "../lib/format";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { DataTable, type Column } from "../ui/data-table";
import { ConfirmDialog } from "../ui/modal";
import { FieldRow, InlineSpinner, PageHeader, Panel, Select, TextArea, TextInput } from "../ui/primitives";
import { useToast } from "../ui/toast";

type Audience = BroadcastAudience;

export function NotificationsView() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const titleId = useId();
  const bodyId = useId();
  const targetId = useId();
  const listingId = useId();
  const examFieldId = useId();
  const groupFieldId = useId();
  const subFieldId = useId();
  const childFieldId = useId();
  const initialTarget = searchParams.get("to") ?? "";
  const initialExam = searchParams.get("exam") ?? "";
  const [audience, setAudience] = useState<Audience>(initialTarget ? "user" : initialExam ? "exam" : "all");
  const [target, setTarget] = useState(initialTarget);
  const [examId, setExamId] = useState(initialExam);
  const [groupId, setGroupId] = useState<string>(STUDY_TAXONOMY[0]?.id ?? "");
  const [subId, setSubId] = useState("");
  const [childId, setChildId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [listing, setListing] = useState(searchParams.get("listing") ?? "");
  const [confirm, setConfirm] = useState(false);

  const stats = useAdminQuery<DashboardStats>(audience === "all" ? "/api/admin/stats" : null);
  // Exam / class audiences: the calendar for the picker, and the audience size once one is picked.
  const examsQuery = useAdminQuery<ExamsResponse>(audience === "exam" ? "/api/admin/exams" : null);
  const today = todayIso();
  const exams = (examsQuery.data?.exams ?? []).filter((e) => e.active && examPhase(e, today) !== "over");
  const group = STUDY_TAXONOMY.find((m) => m.id === groupId);
  const sub = group?.subs.find((s) => s.id === subId);
  const sizePath =
    audience === "exam" && examId
      ? `/api/admin/notifications/audience${qs({ examId })}`
      : audience === "segment" && subId
        ? `/api/admin/notifications/audience${qs({ subId, childId })}`
        : null;
  const size = useAdminQuery<AudienceSize>(sizePath);
  const segmentLabel =
    audience === "exam"
      ? (exams.find((e) => e.id === examId)?.name ?? "this exam")
      : sub
        ? `${sub.name}${childId ? ` · ${sub.children.find((c) => c.id === childId)?.name ?? ""}` : ""}`
        : "";
  const buildPath = useCallback((cursor: string | null) => `/api/admin/notifications${qs({ cursor, pageSize: 20 })}`, []);
  const history = usePagedQuery<BroadcastRecord>(buildPath);

  const send = useAdminMutation(() =>
    adminFetch<BroadcastResult>("/api/admin/notifications", {
      method: "POST",
      body: {
        audience,
        target: audience === "user" ? target.trim() : undefined,
        examId: audience === "exam" ? examId : undefined,
        subId: audience === "segment" ? subId : undefined,
        childId: audience === "segment" && childId ? childId : undefined,
        title: title.trim(),
        body: body.trim(),
        listingId: listing.trim() || undefined,
      },
    }),
  );

  const audienceReady =
    audience === "all" ||
    (audience === "user" && target.trim().length > 0) ||
    (audience === "exam" && examId.length > 0) ||
    (audience === "segment" && subId.length > 0);
  const valid = title.trim().length >= 3 && body.trim().length >= 3 && audienceReady && !(sizePath && size.data?.students === 0);
  const reachable = stats.data?.users.pushEnabled;

  const doSend = async () => {
    try {
      const result = await send.mutate(undefined);
      const b = result.broadcast;
      toast({
        title: "Notification sent",
        description: `${formatNumber(b.recipients)} in-app · ${formatNumber(b.pushSent)} pushes delivered${b.pushFailed ? ` · ${formatNumber(b.pushFailed)} failed` : ""}.`,
        tone: "success",
      });
      setConfirm(false);
      setTitle("");
      setBody("");
      history.refresh();
    } catch (err) {
      toast({ title: "Not sent", description: (err as Error).message, tone: "error" });
    }
  };

  const columns: Array<Column<BroadcastRecord>> = [
    {
      key: "message",
      header: "Message",
      cell: (b) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{b.title}</p>
          <p className="truncate text-xs text-subtle">{truncate(b.body, 80)}</p>
        </div>
      ),
    },
    {
      key: "audience",
      header: "To",
      cell: (b) =>
        b.audience === "all" ? (
          <Badge tone="accent">Everyone</Badge>
        ) : b.audience === "exam" || b.audience === "segment" ? (
          <Badge tone="info">{b.targetLabel ?? (b.audience === "exam" ? "Exam followers" : "Class / course")}</Badge>
        ) : (
          <span className="text-xs text-muted">{b.targetLabel ?? b.targetUid}</span>
        ),
    },
    {
      key: "delivery",
      header: "Delivered",
      hideOnMobile: true,
      cell: (b) => (
        <span className="text-xs text-muted tabular-nums">
          {formatNumber(b.pushSent)} / {formatNumber(b.recipients)}
        </span>
      ),
    },
    { key: "by", header: "Sent by", hideOnMobile: true, cell: (b) => <span className="text-xs text-subtle">{b.createdByEmail ?? "—"}</span> },
    { key: "when", header: "When", align: "right", cell: (b) => <span className="text-xs whitespace-nowrap text-subtle">{formatDateTime(b.createdAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        eyebrow="App"
        title="Notifications"
        description="Send an announcement to every student, to the students preparing for one exam or studying one class or course, or to one student. It arrives as a push and in the app's Notifications screen."
      />

      <div className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Panel title="Compose">
          <div className="grid gap-4">
            <div role="radiogroup" aria-label="Audience" className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "all", label: "Everyone", hint: reachable !== undefined ? `${formatNumber(reachable)} reachable by push` : "All students with push on", icon: Users },
                  { value: "exam", label: "Exam followers", hint: "Counting down to one exam", icon: CalendarClock },
                  { value: "segment", label: "Class or course", hint: "Students who study it", icon: GraduationCap },
                  { value: "user", label: "One student", hint: "By uid or email", icon: Smartphone },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={audience === option.value}
                  onClick={() => setAudience(option.value)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                    audience === option.value ? "border-primary bg-primary-soft" : "border-border hover:border-border-strong",
                  )}
                >
                  <option.icon aria-hidden="true" className={cn("mt-0.5 size-5", audience === option.value ? "text-primary" : "text-subtle")} />
                  <span>
                    <span className="block text-sm font-semibold text-foreground">{option.label}</span>
                    <span className="block text-xs text-subtle">{option.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            {audience === "user" ? (
              <FieldRow label="Student" htmlFor={targetId} hint="Their uid (from the Users page) or the email they sign in with.">
                <TextInput id={targetId} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="uid or email" />
              </FieldRow>
            ) : null}
            {audience === "exam" ? (
              <FieldRow
                label="Exam"
                htmlFor={examFieldId}
                hint={examsQuery.data && exams.length === 0 ? "No upcoming exams. Add them on the Exam calendar page." : "Students who added a countdown to this exam in the app."}
              >
                <Select id={examFieldId} value={examId} onChange={(e) => setExamId(e.target.value)}>
                  <option value="">{examsQuery.isLoading ? "Loading exams…" : "Choose an exam…"}</option>
                  {exams.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} · {formatExamDays(e.date, e.endDate)}
                      {e.followers !== null ? ` · ${formatNumber(e.followers)} following` : ""}
                    </option>
                  ))}
                </Select>
              </FieldRow>
            ) : null}
            {audience === "segment" ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <FieldRow label="Group" htmlFor={groupFieldId}>
                  <Select
                    id={groupFieldId}
                    value={groupId}
                    onChange={(e) => {
                      setGroupId(e.target.value);
                      setSubId("");
                      setChildId("");
                    }}
                  >
                    {STUDY_TAXONOMY.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                </FieldRow>
                <FieldRow label="Board / stream" htmlFor={subFieldId}>
                  <Select
                    id={subFieldId}
                    value={subId}
                    onChange={(e) => {
                      setSubId(e.target.value);
                      setChildId("");
                    }}
                  >
                    <option value="">Choose…</option>
                    {group?.subs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </FieldRow>
                <FieldRow label="Class / course / exam" htmlFor={childFieldId}>
                  <Select id={childFieldId} value={childId} disabled={!sub} onChange={(e) => setChildId(e.target.value)}>
                    <option value="">{sub ? `All of ${sub.name}` : "—"}</option>
                    {sub?.children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </FieldRow>
              </div>
            ) : null}
            {sizePath ? (
              <p className="-mt-1 rounded-xl bg-surface-muted px-3 py-2 text-xs text-muted" aria-live="polite">
                {size.isLoading && !size.data ? (
                  "Counting students…"
                ) : size.error ? (
                  "Could not count this audience."
                ) : size.data ? (
                  size.data.students === 0 ? (
                    "No students match yet, so there is nobody to send to."
                  ) : (
                    <>
                      <span className="font-semibold text-foreground">{formatNumber(size.data.students)}</span>{" "}
                      {size.data.students === 1 ? "student" : "students"}
                      {size.data.reachable !== null ? ` · ${formatNumber(size.data.reachable)} with push on` : ""}. Everyone also
                      gets it in the app&apos;s Notifications screen.
                    </>
                  )
                ) : null}
              </p>
            ) : null}
            <FieldRow label="Title" htmlFor={titleId} hint={`${title.length}/80`}>
              <TextInput id={titleId} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="New books near your college 📚" />
            </FieldRow>
            <FieldRow label="Message" htmlFor={bodyId} hint={`${body.length}/300`}>
              <TextArea id={bodyId} value={body} maxLength={300} rows={4} onChange={(e) => setBody(e.target.value)} />
            </FieldRow>
            <FieldRow label="Open a listing (optional)" htmlFor={listingId} hint="Paste a listing id. Tapping the notification then opens that listing.">
              <TextInput id={listingId} value={listing} onChange={(e) => setListing(e.target.value.trim())} placeholder="Listing id" />
            </FieldRow>
            <div className="flex justify-end">
              <Button onClick={() => (audience === "user" ? void doSend() : setConfirm(true))} disabled={!valid || send.isPending}>
                {send.isPending ? <InlineSpinner /> : <Send aria-hidden="true" />}
                {audience === "all" ? "Send to everyone" : audience === "user" ? "Send" : "Send to these students"}
              </Button>
            </div>
          </div>
        </Panel>

        <div>
          <p className="mb-3 text-[11px] font-semibold tracking-[0.14em] text-subtle uppercase">Preview</p>
          <div className="rounded-[2rem] border border-border bg-deep p-5 shadow-elevated">
            <div className="rounded-2xl bg-surface/95 p-3.5 shadow-card backdrop-blur">
              <div className="flex items-center gap-2 text-[11px] text-subtle">
                <Image src={markImage} alt="" sizes="16px" className="size-4" />
                KitabMandi · now
              </div>
              <p className="mt-1.5 text-sm font-semibold text-foreground">{title || "Notification title"}</p>
              <p className="mt-0.5 text-sm leading-snug text-muted">{body || "Your message appears here."}</p>
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-deep-muted">
              <BellRing aria-hidden="true" className="size-4" />
              Also saved in the app&apos;s Notifications screen.
            </p>
          </div>
        </div>
      </div>

      <h2 className="mb-3 font-display text-lg font-semibold text-foreground">Sent from the portal</h2>
      <DataTable
        columns={columns}
        rows={history.items}
        rowKey={(b) => b.id}
        isLoading={history.isLoading}
        error={history.error}
        onRetry={history.refresh}
        hasMore={history.hasMore}
        isLoadingMore={history.isLoadingMore}
        onLoadMore={history.loadMore}
        emptyTitle="Nothing sent yet"
      />

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={doSend}
        title={audience === "all" ? "Send to every student?" : `Send to ${segmentLabel || "these students"}?`}
        description={
          audience === "all"
            ? `${reachable !== undefined ? `${formatNumber(reachable)} students` : "Every student with push turned on"} will get this push right away. It cannot be recalled.`
            : `${size.data ? `${formatNumber(size.data.students)} ${size.data.students === 1 ? "student" : "students"}` : "These students"} will get this right away. It cannot be recalled.`
        }
        confirmLabel="Send now"
        isPending={send.isPending}
      />
    </>
  );
}
