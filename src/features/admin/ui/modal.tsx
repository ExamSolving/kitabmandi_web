"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Button } from "./button";
import { InlineSpinner, TextArea, TextInput } from "./primitives";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}

/** Accessible modal: focus moves inside and returns on close; Escape and the backdrop close it. */
export function Modal({ open, onClose, title, description, children, footer, size = "md" }: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    const panel = panelRef.current;
    const first =
      panel?.querySelector<HTMLElement>("textarea:not([disabled])") ??
      panel?.querySelector<HTMLElement>("input:not([type='hidden']):not([disabled]), select:not([disabled])") ??
      panel?.querySelector<HTMLElement>("button:not([data-close]), [href], [tabindex]:not([tabindex='-1'])");
    first?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#0b1a12]/45 p-3 backdrop-blur-[3px] sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated motion-safe:animate-dialog-in",
          size === "sm" ? "max-w-md" : size === "lg" ? "max-w-3xl" : "max-w-xl",
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 id={titleId} className="font-display text-lg font-semibold tracking-[-0.01em] text-foreground">
              {title}
            </h2>
            {description ? <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p> : null}
          </div>
          <button
            type="button"
            data-close
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-subtle hover:bg-surface-muted hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </header>
        {children ? <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div> : null}
        {footer ? (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-surface-muted/50 px-5 py-3">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  isPending?: boolean;
  /** Ask for a free-text reason (stored in the audit log). */
  withReason?: boolean;
  reasonLabel?: string;
  reasonRequired?: boolean;
  /** Require typing this word to enable the button (for irreversible actions). */
  typeToConfirm?: string;
  children?: ReactNode;
}

/** Confirmation for consequential actions, with an optional audited reason and type-to-confirm. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  isPending = false,
  withReason = false,
  reasonLabel = "Reason (saved in the audit log)",
  reasonRequired = false,
  typeToConfirm,
  children,
}: ConfirmDialogProps) {
  const reasonId = useId();
  const typedId = useId();
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setReason("");
      setTyped("");
    }
  }

  const blocked = (reasonRequired && reason.trim().length < 3) || (typeToConfirm !== undefined && typed !== typeToConfirm);

  return (
    <Modal
      open={open}
      onClose={isPending ? () => undefined : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "danger" : "primary"}
            size="sm"
            onClick={() => void onConfirm(reason.trim())}
            disabled={isPending || blocked}
          >
            {isPending ? <InlineSpinner /> : null}
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children || withReason || typeToConfirm ? (
        <div className="flex flex-col gap-4">
          {children}
          {withReason ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={reasonId} className="text-sm font-medium text-foreground">
                {reasonLabel}
                {reasonRequired ? <span className="text-error"> *</span> : null}
              </label>
              <TextArea
                id={reasonId}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
                placeholder={reasonRequired ? "Required" : "Optional"}
              />
            </div>
          ) : null}
          {typeToConfirm ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={typedId} className="text-sm font-medium text-foreground">
                Type <span className="font-mono text-error">{typeToConfirm}</span> to confirm
              </label>
              <TextInput id={typedId} value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" />
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
