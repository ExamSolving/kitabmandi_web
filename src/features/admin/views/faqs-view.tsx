"use client";

import { ChevronDown, FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useId, useState } from "react";

import type { FaqCategory, FaqItem } from "@/types/admin";

import { useAdminMutation, useAdminQuery } from "../hooks/use-admin-query";
import { adminFetch } from "../lib/admin-fetch";
import { useCan } from "../shell/admin-session-context";
import { Button } from "../ui/button";
import { ConfirmDialog, Modal } from "../ui/modal";
import { EmptyState, ErrorState, FieldRow, InlineSpinner, PageHeader, Skeleton, TextArea, TextInput } from "../ui/primitives";
import { useToast } from "../ui/toast";

type Editing = { mode: "new"; categoryId: string } | { mode: "edit"; item: FaqItem } | null;

const itemPath = (categoryId: string, itemId: string) =>
  `/api/admin/faqs/${encodeURIComponent(categoryId)}/items/${encodeURIComponent(itemId)}`;

export function FaqsView() {
  const { toast } = useToast();
  const canWrite = useCan("content:write");
  const { data, error, isLoading, refetch } = useAdminQuery<{ categories: FaqCategory[] }>("/api/admin/faqs");
  const [editing, setEditing] = useState<Editing>(null);
  const [newCategory, setNewCategory] = useState(false);
  const [deleteItem, setDeleteItem] = useState<FaqItem | null>(null);
  const [deleteCategory, setDeleteCategory] = useState<FaqCategory | null>(null);

  const mutate = useAdminMutation((input: { path: string; method: "POST" | "PATCH" | "DELETE"; body?: unknown }) =>
    adminFetch(input.path, { method: input.method, body: input.body }),
  );

  const run = async (input: { path: string; method: "POST" | "PATCH" | "DELETE"; body?: unknown }, success: string) => {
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

  const categories = data?.categories ?? [];

  return (
    <>
      <PageHeader
        eyebrow="Support"
        title="Help Centre FAQs"
        description="The questions and answers in the app's Help & Support screen. Changes show up the next time a student opens it."
        actions={
          canWrite ? (
            <Button size="sm" onClick={() => setNewCategory(true)}>
              <FolderPlus aria-hidden="true" /> New category
            </Button>
          ) : null
        }
      />

      {error && !data ? <ErrorState message={error.message} onRetry={refetch} /> : null}
      {isLoading && !data ? (
        <div className="space-y-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : null}
      {data && categories.length === 0 ? (
        <EmptyState
          title="No FAQs in Firestore yet"
          description="The app shows its built-in fallback questions until you add a category here."
          action={
            canWrite ? (
              <Button size="sm" onClick={() => setNewCategory(true)}>
                <FolderPlus aria-hidden="true" /> New category
              </Button>
            ) : null
          }
        />
      ) : null}

      <div className="space-y-5">
        {categories.map((category) => (
          <section key={category.id} className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-foreground">{category.id}</h2>
                <p className="text-xs text-subtle">{category.items.length} {category.items.length === 1 ? "question" : "questions"}</p>
              </div>
              {canWrite ? (
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setEditing({ mode: "new", categoryId: category.id })}>
                    <Plus aria-hidden="true" /> Add question
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Delete category ${category.id}`} onClick={() => setDeleteCategory(category)} className="text-error hover:bg-error-soft hover:text-error">
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              ) : null}
            </header>
            {category.items.length === 0 ? (
              <p className="px-5 py-6 text-sm text-subtle">No questions yet. The app hides empty categories.</p>
            ) : (
              <ul className="divide-y divide-border">
                {category.items.map((item) => (
                  <li key={item.id}>
                    <details className="group px-5 py-3.5">
                      <summary className="flex cursor-pointer items-start gap-3">
                        <span className="mt-0.5 inline-flex min-w-7 justify-center rounded-full bg-surface-muted px-1.5 text-[11px] font-semibold text-subtle tabular-nums">
                          {item.order}
                        </span>
                        <span className="flex-1 text-sm font-medium text-foreground">{item.question || "(no question)"}</span>
                        <ChevronDown aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-subtle transition-transform group-open:rotate-180" />
                      </summary>
                      <div className="mt-3 ml-10">
                        <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted">{item.answer || "(no answer)"}</p>
                        {canWrite ? (
                          <div className="mt-3 flex gap-2">
                            <Button variant="secondary" size="sm" onClick={() => setEditing({ mode: "edit", item })}>
                              <Pencil aria-hidden="true" /> Edit
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteItem(item)} className="text-error hover:bg-error-soft hover:text-error">
                              <Trash2 aria-hidden="true" /> Delete
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {editing ? (
        <FaqItemDialog
          key={editing.mode === "edit" ? editing.item.id : `new-${editing.categoryId}`}
          editing={editing}
          nextOrder={
            editing.mode === "new"
              ? Math.max(0, ...(categories.find((c) => c.id === editing.categoryId)?.items.map((i) => i.order + 1) ?? [0]))
              : 0
          }
          isPending={mutate.isPending}
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            const ok =
              editing.mode === "new"
                ? await run({ path: "/api/admin/faqs", method: "POST", body: { kind: "item", categoryId: editing.categoryId, ...values } }, "Question added")
                : await run({ path: itemPath(editing.item.categoryId, editing.item.id), method: "PATCH", body: values }, "Question updated");
            if (ok) setEditing(null);
          }}
        />
      ) : null}
      {newCategory ? (
        <CategoryDialog
          isPending={mutate.isPending}
          onClose={() => setNewCategory(false)}
          onSave={async (name) => {
            if (await run({ path: "/api/admin/faqs", method: "POST", body: { kind: "category", name } }, "Category created")) setNewCategory(false);
          }}
        />
      ) : null}
      <ConfirmDialog
        open={deleteItem !== null}
        onClose={() => setDeleteItem(null)}
        onConfirm={async () => {
          if (deleteItem && (await run({ path: itemPath(deleteItem.categoryId, deleteItem.id), method: "DELETE" }, "Question deleted"))) setDeleteItem(null);
        }}
        title="Delete this question?"
        description={deleteItem?.question}
        confirmLabel="Delete"
        destructive
        isPending={mutate.isPending}
      />
      <ConfirmDialog
        open={deleteCategory !== null}
        onClose={() => setDeleteCategory(null)}
        onConfirm={async () => {
          if (
            deleteCategory &&
            (await run({ path: `/api/admin/faqs/${encodeURIComponent(deleteCategory.id)}`, method: "DELETE" }, "Category deleted"))
          ) {
            setDeleteCategory(null);
          }
        }}
        title={`Delete “${deleteCategory?.id ?? ""}”?`}
        description={`The category and its ${deleteCategory?.items.length ?? 0} questions are removed from the app.`}
        confirmLabel="Delete category"
        destructive
        isPending={mutate.isPending}
        typeToConfirm="DELETE"
      />
    </>
  );
}

function FaqItemDialog({
  editing,
  nextOrder,
  isPending,
  onClose,
  onSave,
}: {
  editing: NonNullable<Editing>;
  nextOrder: number;
  isPending: boolean;
  onClose: () => void;
  onSave: (values: { question: string; answer: string; order: number }) => void;
}) {
  const initial = editing.mode === "edit" ? editing.item : null;
  const questionId = useId();
  const answerId = useId();
  const orderId = useId();
  const [question, setQuestion] = useState(initial?.question ?? "");
  const [answer, setAnswer] = useState(initial?.answer ?? "");
  const [order, setOrder] = useState(String(initial?.order ?? nextOrder));
  const valid = question.trim().length >= 3 && answer.trim().length >= 3 && /^\d{1,4}$/.test(order);

  return (
    <Modal
      open
      onClose={isPending ? () => undefined : onClose}
      title={initial ? "Edit question" : "New question"}
      description={editing.mode === "new" ? `In “${editing.categoryId}”` : `In “${editing.item.categoryId}”`}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button size="sm" disabled={!valid || isPending} onClick={() => onSave({ question: question.trim(), answer: answer.trim(), order: Number(order) })}>
            {isPending ? <InlineSpinner /> : null}
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <FieldRow label="Question" htmlFor={questionId}>
          <TextInput id={questionId} value={question} maxLength={300} onChange={(e) => setQuestion(e.target.value)} />
        </FieldRow>
        <FieldRow label="Answer" htmlFor={answerId}>
          <TextArea id={answerId} value={answer} maxLength={4000} rows={7} onChange={(e) => setAnswer(e.target.value)} />
        </FieldRow>
        <FieldRow label="Order" htmlFor={orderId} hint="Lower numbers appear first in the app.">
          <TextInput id={orderId} inputMode="numeric" value={order} onChange={(e) => setOrder(e.target.value.replace(/\D/g, ""))} className="w-32" />
        </FieldRow>
      </div>
    </Modal>
  );
}

function CategoryDialog({ isPending, onClose, onSave }: { isPending: boolean; onClose: () => void; onSave: (name: string) => void }) {
  const nameId = useId();
  const [name, setName] = useState("");
  const valid = name.trim().length >= 2 && !name.includes("/");
  return (
    <Modal
      open
      onClose={isPending ? () => undefined : onClose}
      title="New FAQ category"
      description="The name is shown as the category heading in the app."
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button size="sm" disabled={!valid || isPending} onClick={() => onSave(name.trim())}>
            {isPending ? <InlineSpinner /> : null}
            Create
          </Button>
        </>
      }
    >
      <FieldRow label="Category name" htmlFor={nameId} hint="For example: Buying, Selling, Account & Login">
        <TextInput id={nameId} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </FieldRow>
    </Modal>
  );
}
