"use client";

import { BellRing, CalendarClock, CalendarPlus, ExternalLink, Pencil, Sparkles, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useState } from "react";

import { STUDY_TAXONOMY } from "@/config/study-taxonomy";
import { daysBetween, examPhase, isIsoDay, studyCategoryLabel, todayIso, type ExamPhase } from "@/lib/study";
import type { AdminExam, ExamsResponse } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch } from "../lib/admin-fetch";
import { formatExamDays, formatNumber } from "../lib/format";
import { adminLinks } from "../lib/links";
import { useCan } from "../shell/admin-session-context";
import { Badge } from "../ui/badge";
import { Button, buttonClasses } from "../ui/button";
import { DataTable, type Column } from "../ui/data-table";
import { ConfirmDialog, Modal } from "../ui/modal";
import { FieldRow, InlineSpinner, PageHeader, Select, Switch, Tabs, TextArea, TextInput } from "../ui/primitives";
import { StatCard, StatGrid } from "../ui/stat-card";
import { useToast } from "../ui/toast";

type View = "upcoming" | "finished" | "hidden" | "all";
type Editing = { mode: "new" } | { mode: "edit"; exam: AdminExam } | null;

interface ExamForm {
  name: string;
  nameHi: string;
  shortName: string;
  date: string;
  endDate: string;
  tentative: boolean;
  note: string;
  noteHi: string;
  sourceUrl: string;
  mainId: string;
  subId: string;
  childId: string;
  active: boolean;
  order: string;
}

const examPath = (id: string) => `/api/admin/exams/${encodeURIComponent(id)}`;

function countdownLabel(phase: ExamPhase, days: number): string {
  if (phase === "today") return "Today";
  if (phase === "ongoing") return "On now";
  if (phase === "over") return "Finished";
  return days === 1 ? "Tomorrow" : `in ${formatNumber(days)} days`;
}

export function ExamsView() {
  const { toast } = useToast();
  const canWrite = useCan("content:write");
  const canNotify = useCan("notifications:send");
  const { data, error, isLoading, refetch } = useAdminQuery<ExamsResponse>("/api/admin/exams");
  const [view, setView] = useState<View>("upcoming");
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<AdminExam | null>(null);
  const [seedOpen, setSeedOpen] = useState(false);

  const mutate = useAdminMutation((input: { path: string; method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown }) =>
    adminFetch<unknown>(input.path, { method: input.method, body: input.body }),
  );

  const run = async (input: { path: string; method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown }, success: string) => {
    try {
      await mutate.mutate(input);
      toast({ title: success, tone: "success" });
      refetch();
      return true;
    } catch (err) {
      toast({ title: "Could not save", description: (err as Error).message, tone: "error" });
      return false;
    }
  };

  const today = todayIso();
  const exams = useMemo(() => data?.exams ?? [], [data]);
  const groups = useMemo(() => {
    const upcoming = exams.filter((e) => e.active && examPhase(e, today) !== "over");
    const finished = exams.filter((e) => examPhase(e, today) === "over");
    const hidden = exams.filter((e) => !e.active);
    return { upcoming, finished, hidden, all: exams };
  }, [exams, today]);
  const rows = groups[view];

  const followers = groups.upcoming.reduce((sum, e) => sum + (e.followers ?? 0), 0);
  const tentative = groups.upcoming.filter((e) => e.tentative).length;
  const next = groups.upcoming[0];

  const columns: Array<Column<AdminExam>> = [
    {
      key: "exam",
      header: "Exam",
      cell: (e) => (
        <div className="min-w-0">
          <p className="font-medium text-foreground">{e.name}</p>
          <p className="truncate text-xs text-subtle">
            {e.category.sub ? studyCategoryLabel(e.category) : "No category"}
            {e.nameHi ? <span lang="hi"> · {e.nameHi}</span> : null}
          </p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      cell: (e) => (
        <div className="flex flex-col items-start gap-1">
          <span className="text-sm whitespace-nowrap text-foreground">{formatExamDays(e.date, e.endDate)}</span>
          {e.tentative ? <Badge tone="warning">Tentative</Badge> : null}
        </div>
      ),
    },
    {
      key: "countdown",
      header: "Countdown",
      hideOnMobile: true,
      cell: (e) => {
        const phase = examPhase(e, today);
        return (
          <Badge tone={phase === "over" ? "neutral" : phase === "upcoming" ? "primary" : "accent"} dot={phase !== "over"}>
            {countdownLabel(phase, daysBetween(today, e.date))}
          </Badge>
        );
      },
    },
    {
      key: "followers",
      header: "Following",
      align: "right",
      cell: (e) => (
        <div className="flex items-center justify-end gap-1.5">
          <span className="text-sm text-foreground tabular-nums">{e.followers === null ? "—" : formatNumber(e.followers)}</span>
          {canNotify && (e.followers ?? 0) > 0 && examPhase(e, today) !== "over" ? (
            <Link
              href={adminLinks.notifyExam(e.id)}
              className={buttonClasses("ghost", "icon")}
              aria-label={`Notify students following ${e.name}`}
              title="Notify these students"
            >
              <BellRing aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      ),
    },
    {
      key: "visible",
      header: "In app",
      align: "center",
      cell: (e) => (
        <div className="flex justify-center">
          <Switch
            checked={e.active}
            disabled={!canWrite || mutate.isPending}
            label={`${e.active ? "Hide" : "Show"} ${e.name}`}
            onChange={(next) => void run({ path: examPath(e.id), method: "PATCH", body: { active: next } }, next ? "Exam shown" : "Exam hidden")}
          />
        </div>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      cell: (e) => (
        <div className="flex justify-end gap-1">
          {e.sourceUrl ? (
            <a
              href={e.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex size-9 items-center justify-center rounded-xl text-subtle transition-colors hover:bg-surface-muted hover:text-foreground"
              aria-label={`Official website for ${e.name}`}
            >
              <ExternalLink aria-hidden="true" className="size-4" />
            </a>
          ) : null}
          {canWrite ? (
            <>
              <Button variant="ghost" size="icon" aria-label={`Edit ${e.name}`} onClick={() => setEditing({ mode: "edit", exam: e })}>
                <Pencil aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${e.name}`}
                onClick={() => setDeleting(e)}
                className="text-error hover:bg-error-soft hover:text-error"
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="App"
        title="Exam calendar"
        description="The exams students count down to in the app (they follow up to 3 and get reminders 30, 7 and 1 day before). The website's exam calendar shows the same dates. Mark a date tentative until it is officially announced."
        actions={
          canWrite ? (
            <>
              {data && data.defaultsMissing > 0 ? (
                <Button variant="secondary" size="sm" onClick={() => setSeedOpen(true)}>
                  <Sparkles aria-hidden="true" /> Add default exams ({data.defaultsMissing})
                </Button>
              ) : null}
              <Button size="sm" onClick={() => setEditing({ mode: "new" })}>
                <CalendarPlus aria-hidden="true" /> New exam
              </Button>
            </>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Upcoming exams" value={data ? groups.upcoming.length : null} icon={CalendarClock} tone="primary" isLoading={isLoading && !data} />
        <StatCard
          label="Countdowns set"
          value={data ? followers : null}
          hint="Students × exams they follow"
          icon={Users}
          tone="accent"
          isLoading={isLoading && !data}
        />
        <StatCard
          label="Next exam"
          value={next ? countdownLabel(examPhase(next, today), daysBetween(today, next.date)) : data ? "—" : null}
          hint={next?.name}
          icon={CalendarClock}
          tone="info"
          isLoading={isLoading && !data}
        />
        <StatCard
          label="Tentative dates"
          value={data ? tentative : null}
          hint="Confirm on the official site"
          icon={Sparkles}
          tone="warning"
          isLoading={isLoading && !data}
        />
      </StatGrid>

      <Tabs
        className="mb-4"
        label="Show"
        value={view}
        onChange={setView}
        items={[
          { value: "upcoming", label: "Upcoming", count: groups.upcoming.length },
          { value: "finished", label: "Finished", count: groups.finished.length },
          { value: "hidden", label: "Hidden", count: groups.hidden.length },
          { value: "all", label: "All", count: groups.all.length },
        ]}
      />

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(e) => e.id}
        isLoading={isLoading && !data}
        error={error}
        onRetry={refetch}
        emptyTitle={view === "upcoming" ? "No upcoming exams" : "Nothing here"}
        emptyDescription={
          view === "upcoming" && canWrite
            ? data && data.defaultsMissing > 0
              ? "Start with the researched default calendar (CBSE, ICSE, JEE, NEET, CUET, GATE, UPSC and more), then check each date."
              : "Add the exams your students prepare for."
            : undefined
        }
      />

      {editing ? (
        <ExamDialog
          key={editing.mode === "edit" ? editing.exam.id : "new"}
          editing={editing}
          isPending={mutate.isPending}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            const ok =
              editing.mode === "new"
                ? await run({ path: "/api/admin/exams", method: "POST", body }, "Exam added")
                : await run({ path: examPath(editing.exam.id), method: "PUT", body }, "Exam updated");
            if (ok) setEditing(null);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={seedOpen}
        onClose={() => setSeedOpen(false)}
        onConfirm={async () => {
          if (await run({ path: "/api/admin/exams/defaults", method: "POST", body: {} }, "Default exams added")) setSeedOpen(false);
        }}
        title="Add the default exam calendar?"
        description={`Adds ${data?.defaultsMissing ?? 0} exams researched from official announcements (board exams, JEE, NEET, CUET, GATE, UPSC, CAT, CLAT, SSC). Dates not announced yet are marked tentative. Existing exams are never changed.`}
        confirmLabel="Add exams"
        isPending={mutate.isPending}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting && (await run({ path: examPath(deleting.id), method: "DELETE" }, "Exam deleted"))) setDeleting(null);
        }}
        title={`Delete “${deleting?.name ?? ""}”?`}
        description={
          deleting && (deleting.followers ?? 0) > 0
            ? `${formatNumber(deleting.followers)} students follow it; their countdown and reminders stop. To keep it for later, hide it instead.`
            : "It disappears from the app and the website. To keep it for later, hide it instead."
        }
        confirmLabel="Delete exam"
        destructive
        isPending={mutate.isPending}
      />
    </>
  );
}

/* ── Add / edit ──────────────────────────────────────────────────────────── */

function initialForm(editing: NonNullable<Editing>): ExamForm {
  if (editing.mode === "new") {
    return {
      name: "",
      nameHi: "",
      shortName: "",
      date: "",
      endDate: "",
      tentative: false,
      note: "",
      noteHi: "",
      sourceUrl: "",
      mainId: "competitive_exams",
      subId: "",
      childId: "",
      active: true,
      order: "0",
    };
  }
  const e = editing.exam;
  return {
    name: e.name,
    nameHi: e.nameHi,
    shortName: e.shortName,
    date: e.date,
    endDate: e.endDate ?? "",
    tentative: e.tentative,
    note: e.note,
    noteHi: e.noteHi,
    sourceUrl: e.sourceUrl,
    mainId: e.category.mainId || "competitive_exams",
    subId: e.category.subId,
    childId: e.category.childId,
    active: e.active,
    order: String(e.order),
  };
}

function ExamDialog({
  editing,
  isPending,
  onClose,
  onSave,
}: {
  editing: NonNullable<Editing>;
  isPending: boolean;
  onClose: () => void;
  onSave: (body: Record<string, unknown>) => void;
}) {
  const ids = {
    name: useId(),
    nameHi: useId(),
    shortName: useId(),
    main: useId(),
    sub: useId(),
    child: useId(),
    date: useId(),
    endDate: useId(),
    note: useId(),
    noteHi: useId(),
    source: useId(),
    order: useId(),
  };
  const [form, setForm] = useState<ExamForm>(() => initialForm(editing));
  const set = <K extends keyof ExamForm>(key: K, value: ExamForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const main = STUDY_TAXONOMY.find((m) => m.id === form.mainId) ?? STUDY_TAXONOMY[0];
  const sub = main?.subs.find((s) => s.id === form.subId);

  const dateOk = isIsoDay(form.date);
  const endOk = form.endDate === "" || (isIsoDay(form.endDate) && form.endDate > form.date);
  const urlOk = form.sourceUrl.trim() === "" || /^https?:\/\/\S+\.\S+/.test(form.sourceUrl.trim());
  const valid = form.name.trim().length >= 3 && dateOk && endOk && urlOk && Boolean(sub) && /^\d{1,3}$/.test(form.order);

  const save = () =>
    onSave({
      name: form.name.trim(),
      nameHi: form.nameHi.trim(),
      shortName: form.shortName.trim(),
      date: form.date,
      endDate: form.endDate || null,
      tentative: form.tentative,
      note: form.note.trim(),
      noteHi: form.noteHi.trim(),
      sourceUrl: form.sourceUrl.trim(),
      subId: form.subId,
      childId: form.childId,
      active: form.active,
      order: Number(form.order),
    });

  return (
    <Modal
      open
      size="lg"
      onClose={isPending ? () => undefined : onClose}
      title={editing.mode === "new" ? "New exam" : "Edit exam"}
      description="Students see the English or Hindi name and note, depending on their app language."
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button size="sm" disabled={!valid || isPending} onClick={save}>
            {isPending ? <InlineSpinner /> : null}
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FieldRow label="Name" htmlFor={ids.name} hint="Include the year and session, e.g. “JEE Main 2027 · Session 1”.">
            <TextInput id={ids.name} value={form.name} maxLength={120} onChange={(e) => set("name", e.target.value)} />
          </FieldRow>
        </div>
        <FieldRow label="Short name" htmlFor={ids.shortName} hint="Used in reminders: “7 days to JEE Main”.">
          <TextInput id={ids.shortName} value={form.shortName} maxLength={40} onChange={(e) => set("shortName", e.target.value)} placeholder="JEE Main" />
        </FieldRow>
        <FieldRow label="Hindi name (optional)" htmlFor={ids.nameHi}>
          <TextInput id={ids.nameHi} lang="hi" value={form.nameHi} maxLength={160} onChange={(e) => set("nameHi", e.target.value)} />
        </FieldRow>

        <FieldRow label="Group" htmlFor={ids.main}>
          <Select
            id={ids.main}
            value={form.mainId}
            onChange={(e) => setForm((f) => ({ ...f, mainId: e.target.value, subId: "", childId: "" }))}
          >
            {STUDY_TAXONOMY.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </FieldRow>
        <FieldRow label="Category" htmlFor={ids.sub} hint="Matches the app’s categories, so the right students see it suggested.">
          <Select id={ids.sub} value={form.subId} onChange={(e) => setForm((f) => ({ ...f, subId: e.target.value, childId: "" }))}>
            <option value="">Choose…</option>
            {main?.subs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </FieldRow>
        <div className="sm:col-span-2">
          <FieldRow label="Exam / class" htmlFor={ids.child}>
            <Select id={ids.child} value={form.childId} disabled={!sub} onChange={(e) => set("childId", e.target.value)}>
              <option value="">{sub ? `All of ${sub.name}` : "Choose a category first"}</option>
              {sub?.children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </FieldRow>
        </div>

        <FieldRow label="First day" htmlFor={ids.date}>
          <TextInput id={ids.date} type="date" value={form.date} onChange={(e) => set("date", e.target.value)} aria-invalid={form.date !== "" && !dateOk} />
        </FieldRow>
        <FieldRow label="Last day (optional)" htmlFor={ids.endDate} hint={endOk ? "For exams held over several days." : "Must be after the first day."}>
          <TextInput
            id={ids.endDate}
            type="date"
            value={form.endDate}
            min={form.date || undefined}
            onChange={(e) => set("endDate", e.target.value)}
            aria-invalid={!endOk}
          />
        </FieldRow>

        <div className="flex items-start justify-between gap-4 rounded-xl border border-border p-3 sm:col-span-2">
          <div>
            <p className="text-sm font-medium text-foreground">Tentative date</p>
            <p className="text-xs leading-relaxed text-muted">
              Not announced yet. The app labels it “Tentative” and only sends the 30- and 7-day reminders, worded as expected dates.
            </p>
          </div>
          <Switch checked={form.tentative} onChange={(v) => set("tentative", v)} label="Tentative date" />
        </div>

        <FieldRow label="Note (optional)" htmlFor={ids.note} hint="Shown under the exam on the website, e.g. shifts or buffer days.">
          <TextArea id={ids.note} rows={3} value={form.note} maxLength={400} onChange={(e) => set("note", e.target.value)} />
        </FieldRow>
        <FieldRow label="Hindi note (optional)" htmlFor={ids.noteHi}>
          <TextArea id={ids.noteHi} lang="hi" rows={3} value={form.noteHi} maxLength={500} onChange={(e) => set("noteHi", e.target.value)} />
        </FieldRow>

        <div className="sm:col-span-2">
          <FieldRow label="Official website" htmlFor={ids.source} hint={urlOk ? "Where students can confirm the schedule." : "Use a full web link (https://…)."}>
            <TextInput
              id={ids.source}
              type="url"
              value={form.sourceUrl}
              maxLength={300}
              onChange={(e) => set("sourceUrl", e.target.value)}
              placeholder="https://jeemain.nta.nic.in"
              aria-invalid={!urlOk}
            />
          </FieldRow>
        </div>

        <FieldRow label="Order" htmlFor={ids.order} hint="Tie-breaker for exams on the same day (lower first).">
          <TextInput id={ids.order} inputMode="numeric" className="w-28" value={form.order} onChange={(e) => set("order", e.target.value.replace(/\D/g, "").slice(0, 3))} />
        </FieldRow>
        <div className="flex items-center justify-between gap-4 self-end rounded-xl border border-border p-3">
          <div>
            <p className="text-sm font-medium text-foreground">Show in the app</p>
            <p className="text-xs text-muted">and on the website</p>
          </div>
          <Switch checked={form.active} onChange={(v) => set("active", v)} label="Show in the app" />
        </div>
      </div>
    </Modal>
  );
}
