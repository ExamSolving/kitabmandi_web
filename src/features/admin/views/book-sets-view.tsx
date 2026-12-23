"use client";

import { BookCopy, CalendarRange, ListPlus, Pencil, Plus, Sparkles, Trash2, TriangleAlert, X } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { STUDY_TAXONOMY } from "@/config/study-taxonomy";
import { formatMonthDay, isMonthDay, setSeasonActive } from "@/lib/sets";
import { studyCategoryLabel } from "@/lib/study";
import type { AdminSetTemplate, SetTemplatesResponse } from "@/types/admin";
import type { SetSeasonMode, SetTemplateItem } from "@/types/sets";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch } from "../lib/admin-fetch";
import { formatDateTime, formatNumber } from "../lib/format";
import { useCan } from "../shell/admin-session-context";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { DataTable, type Column } from "../ui/data-table";
import { ConfirmDialog, Modal } from "../ui/modal";
import { FieldRow, InlineSpinner, PageHeader, Panel, Select, Switch, Tabs, TextArea, TextInput } from "../ui/primitives";
import { StatCard, StatGrid } from "../ui/stat-card";
import { useToast } from "../ui/toast";

type View = "active" | "hidden" | "all";
type Editing = { mode: "new" } | { mode: "edit"; template: AdminSetTemplate } | null;
type Method = "POST" | "PUT" | "PATCH" | "DELETE";

const templatePath = (id: string) => `/api/admin/set-templates/${encodeURIComponent(id)}`;
const MAX_ITEMS = 40;

function listLabel(t: Pick<AdminSetTemplate, "name" | "variant">): string {
  return t.variant ? `${t.name} · ${t.variant}` : t.name;
}

export function BookSetsView() {
  const { toast } = useToast();
  const canWrite = useCan("content:write");
  const { data, error, isLoading, refetch } = useAdminQuery<SetTemplatesResponse>("/api/admin/set-templates");
  const [view, setView] = useState<View>("active");
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<AdminSetTemplate | null>(null);
  const [seedOpen, setSeedOpen] = useState(false);

  const mutate = useAdminMutation((input: { path: string; method: Method; body?: unknown }) =>
    adminFetch<unknown>(input.path, { method: input.method, body: input.body }),
  );

  const run = async (input: { path: string; method: Method; body?: unknown }, success: string) => {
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

  const templates = useMemo(() => data?.templates ?? [], [data]);
  const groups = useMemo(
    () => ({
      active: templates.filter((t) => t.active),
      hidden: templates.filter((t) => !t.active),
      all: templates,
    }),
    [templates],
  );
  const withNotice = groups.active.filter((t) => t.notice).length;
  const seasonOn = data ? setSeasonActive(data.season) : false;

  const columns: Array<Column<AdminSetTemplate>> = [
    {
      key: "list",
      header: "Book list",
      cell: (t) => (
        <div className="min-w-0 max-w-[20rem] lg:max-w-[26rem]">
          <p className="truncate font-medium text-foreground">{listLabel(t)}</p>
          <p className="truncate text-xs text-subtle">
            {t.category.sub ? studyCategoryLabel(t.category) : "No category"}
            {t.nameHi ? <span lang="hi"> · {t.nameHi}</span> : null}
          </p>
          {t.notice ? (
            <p className="mt-1 flex items-start gap-1 text-xs text-warning">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
              <span className="line-clamp-2">{t.notice}</span>
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "books",
      header: "Books",
      cell: (t) => {
        const core = t.items.filter((i) => i.core).length;
        return (
          <span className="text-sm whitespace-nowrap text-foreground tabular-nums">
            {core} core{t.items.length > core ? <span className="text-subtle"> + {t.items.length - core} optional</span> : null}
          </span>
        );
      },
    },
    {
      key: "session",
      header: "Session",
      hideOnMobile: true,
      cell: (t) => <span className="text-sm text-muted">{t.session || "—"}</span>,
    },
    {
      key: "listings",
      header: "Live sets",
      align: "right",
      cell: (t) => <span className="text-sm text-foreground tabular-nums">{t.listings === null ? "—" : formatNumber(t.listings)}</span>,
    },
    {
      key: "visible",
      header: "In app",
      align: "center",
      cell: (t) => (
        <div className="flex justify-center">
          <Switch
            checked={t.active}
            disabled={!canWrite || mutate.isPending}
            label={`${t.active ? "Hide" : "Show"} ${listLabel(t)}`}
            onChange={(next) => void run({ path: templatePath(t.id), method: "PATCH", body: { active: next } }, next ? "List shown" : "List hidden")}
          />
        </div>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      cell: (t) =>
        canWrite ? (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" aria-label={`Edit ${listLabel(t)}`} onClick={() => setEditing({ mode: "edit", template: t })}>
              <Pencil aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${listLabel(t)}`}
              onClick={() => setDeleting(t)}
              className="text-error hover:bg-error-soft hover:text-error"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="App"
        title="Book sets"
        description="Students can sell all their books for a class as one “complete set”. These lists are the standard books for each class or stream: the app ticks them for the seller and shows buyers what is in a set and what is missing. The website's /book-sets page shows them too. Check the lists every February, when NCERT announces new books."
        actions={
          canWrite ? (
            <>
              {data && data.defaultsMissing > 0 ? (
                <Button variant="secondary" size="sm" onClick={() => setSeedOpen(true)}>
                  <Sparkles aria-hidden="true" /> Add default lists ({data.defaultsMissing})
                </Button>
              ) : null}
              <Button size="sm" onClick={() => setEditing({ mode: "new" })}>
                <ListPlus aria-hidden="true" /> New list
              </Button>
            </>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Book lists in the app" value={data ? groups.active.length : null} icon={BookCopy} tone="primary" isLoading={isLoading && !data} />
        <StatCard
          label="Live sets"
          value={data ? data.liveSets : null}
          hint="Set listings for sale now"
          icon={Sparkles}
          tone="accent"
          isLoading={isLoading && !data}
        />
        <StatCard
          label="Book season"
          value={data ? (seasonOn ? "On now" : "Off") : null}
          hint={
            data
              ? data.season.mode === "auto"
                ? `Auto: ${formatMonthDay(data.season.start)} – ${formatMonthDay(data.season.end)}`
                : data.season.mode === "on"
                  ? "Always on"
                  : "Switched off"
              : undefined
          }
          icon={CalendarRange}
          tone={seasonOn ? "success" : "info"}
          isLoading={isLoading && !data}
        />
        <StatCard
          label="Lists with a notice"
          value={data ? withNotice : null}
          hint="Books changing soon"
          icon={TriangleAlert}
          tone="warning"
          isLoading={isLoading && !data}
        />
      </StatGrid>

      {data ? <SeasonPanel key={`${data.season.mode}-${data.season.start}-${data.season.end}`} data={data} canWrite={canWrite} onSaved={refetch} /> : null}

      <Tabs
        className="mb-4"
        label="Show"
        value={view}
        onChange={setView}
        items={[
          { value: "active", label: "In the app", count: groups.active.length },
          { value: "hidden", label: "Hidden", count: groups.hidden.length },
          { value: "all", label: "All", count: groups.all.length },
        ]}
      />

      <DataTable
        columns={columns}
        rows={groups[view]}
        rowKey={(t) => t.id}
        isLoading={isLoading && !data}
        error={error}
        onRetry={refetch}
        emptyTitle={view === "active" ? "No book lists yet" : "Nothing here"}
        emptyDescription={
          view === "active" && canWrite
            ? data && data.defaultsMissing > 0
              ? "Start with the default CBSE (NCERT) lists for Classes 1–12, then add your state board or ICSE lists."
              : "Add the standard books of a class or course."
            : undefined
        }
      />

      {editing ? (
        <TemplateDialog
          key={editing.mode === "edit" ? editing.template.id : "new"}
          editing={editing}
          isPending={mutate.isPending}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            const ok =
              editing.mode === "new"
                ? await run({ path: "/api/admin/set-templates", method: "POST", body }, "Book list added")
                : await run({ path: templatePath(editing.template.id), method: "PUT", body }, "Book list updated");
            if (ok) setEditing(null);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={seedOpen}
        onClose={() => setSeedOpen(false)}
        onConfirm={async () => {
          if (await run({ path: "/api/admin/set-templates/defaults", method: "POST", body: {} }, "Default lists added")) setSeedOpen(false);
        }}
        title="Add the default book lists?"
        description={`Adds ${data?.defaultsMissing ?? 0} CBSE (NCERT) lists for Classes 1–12, with one list per stream for Classes 11 and 12, from NCERT's 2026-27 textbook list. Classes 10 and 11 carry a notice because NCERT has announced new books for 2027-28. Existing lists are never changed.`}
        confirmLabel="Add lists"
        isPending={mutate.isPending}
      />
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting && (await run({ path: templatePath(deleting.id), method: "DELETE" }, "Book list deleted"))) setDeleting(null);
        }}
        title={`Delete “${deleting ? listLabel(deleting) : ""}”?`}
        description={
          deleting && (deleting.listings ?? 0) > 0
            ? `${formatNumber(deleting.listings)} live sets were made from it. They keep their own list of books. To keep the list for later, hide it instead.`
            : "Sellers can no longer start a set from it, and it leaves the website. To keep it for later, hide it instead."
        }
        confirmLabel="Delete list"
        destructive
        isPending={mutate.isPending}
      />
    </>
  );
}

/* ── Book season ─────────────────────────────────────────────────────────── */

function SeasonPanel({ data, canWrite, onSaved }: { data: SetTemplatesResponse; canWrite: boolean; onSaved: () => void }) {
  const { toast } = useToast();
  const ids = { mode: useId(), start: useId(), end: useId() };
  const [mode, setMode] = useState<SetSeasonMode>(data.season.mode);
  const [start, setStart] = useState(data.season.start);
  const [end, setEnd] = useState(data.season.end);
  const save = useAdminMutation((body: { mode: SetSeasonMode; start: string; end: string }) =>
    adminFetch<unknown>("/api/admin/set-templates/season", { method: "PUT", body }),
  );

  const datesOk = isMonthDay(start) && isMonthDay(end);
  const dirty = mode !== data.season.mode || start !== data.season.start || end !== data.season.end;
  const preview = datesOk ? setSeasonActive({ mode, start, end }) : false;

  return (
    <Panel
      className="mb-6"
      title="Book season"
      description="While it is on, the app shows a “New session, new books” card on Home and moves complete sets near the top. Students in a class see “Sell my Class 9 set” and “Find a Class 10 set”."
      actions={
        data.season.updatedAt ? (
          <span className="text-xs text-subtle">
            Changed {formatDateTime(data.season.updatedAt)}
            {data.season.updatedByEmail ? ` by ${data.season.updatedByEmail}` : ""}
          </span>
        ) : !data.season.saved ? (
          <Badge tone="neutral">App default</Badge>
        ) : null
      }
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,9rem)_minmax(0,9rem)_1fr] sm:items-end">
        <FieldRow label="Mode" htmlFor={ids.mode} hint={mode === "auto" ? "Repeats every year" : mode === "on" ? "Until you change it" : "No promotion"}>
          <Select id={ids.mode} value={mode} disabled={!canWrite} onChange={(e) => setMode(e.target.value as SetSeasonMode)}>
            <option value="auto">Auto (every year)</option>
            <option value="on">Always on</option>
            <option value="off">Off</option>
          </Select>
        </FieldRow>
        <FieldRow label="From (MM-DD)" htmlFor={ids.start} hint={isMonthDay(start) ? formatMonthDay(start) : "e.g. 02-15"}>
          <TextInput
            id={ids.start}
            value={start}
            maxLength={5}
            disabled={!canWrite || mode !== "auto"}
            onChange={(e) => setStart(e.target.value.trim())}
            aria-invalid={!isMonthDay(start)}
          />
        </FieldRow>
        <FieldRow label="To (MM-DD)" htmlFor={ids.end} hint={isMonthDay(end) ? formatMonthDay(end) : "e.g. 07-15"}>
          <TextInput
            id={ids.end}
            value={end}
            maxLength={5}
            disabled={!canWrite || mode !== "auto"}
            onChange={(e) => setEnd(e.target.value.trim())}
            aria-invalid={!isMonthDay(end)}
          />
        </FieldRow>
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <Badge tone={preview ? "success" : "neutral"} dot>
            {preview ? "On today" : "Off today"}
          </Badge>
          {canWrite ? (
            <Button
              size="sm"
              disabled={!dirty || !datesOk || save.isPending}
              onClick={async () => {
                try {
                  await save.mutate({ mode, start, end });
                  toast({ title: "Book season saved", description: "The app picks it up the next time it is opened.", tone: "success" });
                  onSaved();
                } catch (err) {
                  toast({ title: "Could not save", description: (err as Error).message, tone: "error" });
                }
              }}
            >
              {save.isPending ? <InlineSpinner /> : null}
              Save
            </Button>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}

/* ── Add / edit ──────────────────────────────────────────────────────────── */

interface ItemRow extends SetTemplateItem {
  key: number;
}

interface TemplateForm {
  name: string;
  nameHi: string;
  variant: string;
  variantHi: string;
  mainId: string;
  subId: string;
  childId: string;
  session: string;
  notice: string;
  noticeHi: string;
  items: ItemRow[];
  active: boolean;
  order: string;
}

let rowKey = 0;
const row = (item?: SetTemplateItem): ItemRow => ({ key: ++rowKey, title: item?.title ?? "", subject: item?.subject ?? "", core: item?.core ?? true });

function initialForm(editing: NonNullable<Editing>): TemplateForm {
  if (editing.mode === "new") {
    return {
      name: "",
      nameHi: "",
      variant: "",
      variantHi: "",
      mainId: "school_books",
      subId: "",
      childId: "",
      session: "",
      notice: "",
      noticeHi: "",
      items: [row(), row(), row()],
      active: true,
      order: "0",
    };
  }
  const t = editing.template;
  return {
    name: t.name,
    nameHi: t.nameHi,
    variant: t.variant,
    variantHi: t.variantHi,
    mainId: t.category.mainId || "school_books",
    subId: t.category.subId,
    childId: t.category.childId,
    session: t.session,
    notice: t.notice,
    noticeHi: t.noticeHi,
    items: t.items.map((i) => row(i)),
    active: t.active,
    order: String(t.order),
  };
}

function TemplateDialog({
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
    variant: useId(),
    variantHi: useId(),
    main: useId(),
    sub: useId(),
    child: useId(),
    session: useId(),
    notice: useId(),
    noticeHi: useId(),
    order: useId(),
    paste: useId(),
  };
  const [form, setForm] = useState<TemplateForm>(() => initialForm(editing));
  const [paste, setPaste] = useState("");
  const set = <K extends keyof TemplateForm>(key: K, value: TemplateForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const main = STUDY_TAXONOMY.find((m) => m.id === form.mainId) ?? STUDY_TAXONOMY[0];
  const sub = main?.subs.find((s) => s.id === form.subId);

  // A new list is named after its class ("CBSE Class 10") until the admin types a name.
  const [nameTouched, setNameTouched] = useState(editing.mode === "edit");
  const pickCategory = (subId: string, childId: string) =>
    setForm((f) => {
      const s = main?.subs.find((x) => x.id === subId);
      const c = s?.children.find((x) => x.id === childId);
      const auto = s ? (c ? `${s.name} ${c.name}` : s.name) : f.name;
      return { ...f, subId, childId, name: nameTouched ? f.name : auto };
    });

  const filled = form.items.filter((i) => i.title.trim());
  const sessionOk = form.session === "" || /^\d{4}-\d{2}$/.test(form.session);
  const valid =
    form.name.trim().length >= 3 && Boolean(sub) && filled.length >= 2 && filled.length <= MAX_ITEMS && sessionOk && /^\d{1,4}$/.test(form.order);

  const updateItem = (key: number, patch: Partial<SetTemplateItem>) =>
    setForm((f) => ({ ...f, items: f.items.map((i) => (i.key === key ? { ...i, ...patch } : i)) }));
  const removeItem = (key: number) => setForm((f) => ({ ...f, items: f.items.filter((i) => i.key !== key) }));

  // "Title | Subject | optional" — one book per line.
  const addPasted = () => {
    const rows = paste
      .split("\n")
      .map((line) => line.split("|").map((p) => p.trim()))
      .filter((parts) => parts[0])
      .map((parts) => row({ title: parts[0] ?? "", subject: parts[1] ?? "", core: !/^opt/i.test(parts[2] ?? "") }));
    setForm((f) => ({ ...f, items: [...f.items.filter((i) => i.title.trim()), ...rows].slice(0, MAX_ITEMS) }));
    setPaste("");
  };

  const save = () =>
    onSave({
      name: form.name.trim(),
      nameHi: form.nameHi.trim(),
      variant: form.variant.trim(),
      variantHi: form.variantHi.trim(),
      subId: form.subId,
      childId: form.childId,
      session: form.session.trim(),
      notice: form.notice.trim(),
      noticeHi: form.noticeHi.trim(),
      items: filled.map(({ title, subject, core }) => ({ title: title.trim(), subject: subject.trim(), core })),
      active: form.active,
      order: Number(form.order),
    });

  return (
    <Modal
      open
      size="lg"
      onClose={isPending ? () => undefined : onClose}
      title={editing.mode === "new" ? "New book list" : "Edit book list"}
      description="Students see the English or Hindi name, stream and notice, depending on their app language. Book titles are shown as written."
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
        <FieldRow label="Group" htmlFor={ids.main}>
          <Select id={ids.main} value={form.mainId} onChange={(e) => setForm((f) => ({ ...f, mainId: e.target.value, subId: "", childId: "" }))}>
            {STUDY_TAXONOMY.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </FieldRow>
        <FieldRow label="Board / course" htmlFor={ids.sub}>
          <Select id={ids.sub} value={form.subId} onChange={(e) => pickCategory(e.target.value, "")}>
            <option value="">Choose…</option>
            {main?.subs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </FieldRow>
        <div className="sm:col-span-2">
          <FieldRow label="Class / year" htmlFor={ids.child} hint="Sellers in this class get this list when they turn on “Selling the whole set?”.">
            <Select id={ids.child} value={form.childId} disabled={!sub} onChange={(e) => pickCategory(form.subId, e.target.value)}>
              <option value="">{sub ? `All of ${sub.name}` : "Choose a board or course first"}</option>
              {sub?.children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </FieldRow>
        </div>

        <FieldRow label="Name" htmlFor={ids.name}>
          <TextInput
            id={ids.name}
            value={form.name}
            maxLength={80}
            onChange={(e) => {
              setNameTouched(true);
              set("name", e.target.value);
            }}
            placeholder="CBSE Class 10"
          />
        </FieldRow>
        <FieldRow label="Hindi name (optional)" htmlFor={ids.nameHi}>
          <TextInput id={ids.nameHi} lang="hi" value={form.nameHi} maxLength={100} onChange={(e) => set("nameHi", e.target.value)} placeholder="CBSE कक्षा 10" />
        </FieldRow>
        <FieldRow label="Stream (optional)" htmlFor={ids.variant} hint="When a class has several lists: Science (PCM), Commerce…">
          <TextInput id={ids.variant} value={form.variant} maxLength={40} onChange={(e) => set("variant", e.target.value)} />
        </FieldRow>
        <FieldRow label="Hindi stream (optional)" htmlFor={ids.variantHi}>
          <TextInput id={ids.variantHi} lang="hi" value={form.variantHi} maxLength={60} onChange={(e) => set("variantHi", e.target.value)} />
        </FieldRow>

        <FieldRow label="Session" htmlFor={ids.session} hint={sessionOk ? "Shown on sets: “Session 2026-27”." : "Use a session like 2026-27."}>
          <TextInput id={ids.session} value={form.session} maxLength={7} onChange={(e) => set("session", e.target.value.trim())} placeholder="2026-27" aria-invalid={!sessionOk} />
        </FieldRow>
        <FieldRow label="Order" htmlFor={ids.order} hint="Lower first (Class 1 = 10, Class 12 PCM = 121).">
          <TextInput id={ids.order} inputMode="numeric" className="w-28" value={form.order} onChange={(e) => set("order", e.target.value.replace(/\D/g, "").slice(0, 4))} />
        </FieldRow>

        <FieldRow label="Notice (optional)" htmlFor={ids.notice} hint="Shown to sellers and buyers, e.g. when NCERT is changing the books.">
          <TextArea id={ids.notice} rows={3} value={form.notice} maxLength={300} onChange={(e) => set("notice", e.target.value)} />
        </FieldRow>
        <FieldRow label="Hindi notice (optional)" htmlFor={ids.noticeHi}>
          <TextArea id={ids.noticeHi} lang="hi" rows={3} value={form.noticeHi} maxLength={400} onChange={(e) => set("noticeHi", e.target.value)} />
        </FieldRow>

        <div className="sm:col-span-2">
          <div className="mb-2 flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-foreground">Books ({filled.length})</p>
              <p className="text-xs text-muted">
                Core books make a set “complete”. Untick “Core” for optional ones (second language, Sanskrit, workbook, elective).
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={form.items.length >= MAX_ITEMS}
              onClick={() => setForm((f) => ({ ...f, items: [...f.items, row()] }))}
            >
              <Plus aria-hidden="true" /> Add book
            </Button>
          </div>
          <ul className="space-y-2">
            {form.items.map((item, index) => (
              <li key={item.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,10rem)_auto_auto] items-center gap-2">
                <TextInput
                  aria-label={`Book ${index + 1} title`}
                  value={item.title}
                  maxLength={80}
                  placeholder="Book title"
                  onChange={(e) => updateItem(item.key, { title: e.target.value })}
                />
                <TextInput
                  aria-label={`Book ${index + 1} subject`}
                  value={item.subject}
                  maxLength={40}
                  placeholder="Subject"
                  onChange={(e) => updateItem(item.key, { subject: e.target.value })}
                />
                <label className="inline-flex items-center gap-2 text-xs text-muted">
                  <Switch checked={item.core} onChange={(v) => updateItem(item.key, { core: v })} label={`Book ${index + 1} is core`} />
                  Core
                </label>
                <Button variant="ghost" size="icon" aria-label={`Remove book ${index + 1}`} onClick={() => removeItem(item.key)}>
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
          <details className="mt-3 rounded-xl border border-border p-3">
            <summary className="cursor-pointer text-sm font-medium text-foreground">Paste a list</summary>
            <FieldRow label="One book per line: Title | Subject | optional" htmlFor={ids.paste}>
              <TextArea
                id={ids.paste}
                rows={5}
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                placeholder={"First Flight | English\nWords and Expressions 2 | English | optional"}
              />
            </FieldRow>
            <Button className="mt-2" variant="secondary" size="sm" disabled={!paste.trim()} onClick={addPasted}>
              Add these books
            </Button>
          </details>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-3 sm:col-span-2">
          <div>
            <p className="text-sm font-medium text-foreground">Show in the app</p>
            <p className="text-xs text-muted">and on the website&apos;s /book-sets page</p>
          </div>
          <Switch checked={form.active} onChange={(v) => set("active", v)} label="Show in the app" />
        </div>
      </div>
    </Modal>
  );
}
