import Link from "next/link";

import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { PlayStoreBadge } from "@/components/ui/play-store-badge";
import { localizePath, type Locale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import type { Dictionary } from "@/i18n/types";
import { revealDelay } from "@/lib/reveal";
import { getPublicSetTemplates } from "@/lib/set-templates.server";
import { subjectLabel } from "@/lib/sets";
import type { SetTemplateRecord } from "@/types/sets";

interface Board {
  key: string;
  label: string;
  templates: SetTemplateRecord[];
}

/** Lists grouped by board or course ("CBSE"), in the portal's order. */
function boardsOf(templates: SetTemplateRecord[]): Board[] {
  const boards: Board[] = [];
  const byKey = new Map<string, Board>();
  for (const t of templates) {
    const key = t.category.subId || "other";
    let board = byKey.get(key);
    if (!board) {
      board = { key, label: t.category.sub || t.name, templates: [] };
      byKey.set(key, board);
      boards.push(board);
    }
    board.templates.push(t);
  }
  return boards;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}

/** Public book lists: the standard books of each class, the same lists sellers start a set from. */
export async function BookLists() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const t = dict.bookSets;
  const templates = await getPublicSetTemplates();
  const boards = boardsOf(templates);

  return (
    <>
      <header className="relative isolate overflow-hidden border-b border-border bg-surface-muted">
        <div
          aria-hidden="true"
          className="bg-dots absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top_right,#000_10%,transparent_70%)]"
        />
        <Container className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end">
          <div>
            <Link
              href={localizePath(locale)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-primary"
            >
              <Icon name="arrow_back" className="size-4" />
              {dict.common.backToHome}
            </Link>
            <p className="mt-6 flex w-fit items-center gap-2.5 text-xs font-semibold tracking-[0.18em] text-accent-strong uppercase">
              <span aria-hidden="true" className="h-px w-6 bg-current opacity-70" />
              {t.eyebrow}
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.4rem,1.6rem+3vw,3.6rem)] leading-[1.05] font-semibold tracking-[-0.025em]">
              {t.title}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{t.intro}</p>
            <p className="mt-4 flex max-w-2xl items-start gap-2 text-sm text-subtle">
              <Icon name="verified_user" className="mt-0.5 size-4 shrink-0 text-primary" />
              {t.sourcesNote}
            </p>
          </div>

          <aside className="rounded-3xl border border-border bg-surface p-6 shadow-card">
            <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent-strong">
              <Icon name="auto_stories" className="size-6" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold tracking-[-0.01em] text-foreground">{t.appTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t.appText}</p>
            <PlayStoreBadge medium="sets" className="mt-5" />
          </aside>
        </Container>
      </header>

      {boards.length === 0 ? (
        <Container className="py-20 text-center">
          <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon name="menu_book" className="size-7" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold">{t.emptyTitle}</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted">{t.emptyText}</p>
        </Container>
      ) : (
        <Container className="space-y-16 py-16 sm:py-20">
          {boards.map((board) => (
            <section key={board.key} aria-labelledby={`board-${board.key}`}>
              <h2
                id={`board-${board.key}`}
                lang="en"
                className="font-display text-[clamp(1.5rem,1.2rem+1vw,2rem)] font-semibold tracking-[-0.02em] text-foreground"
              >
                {board.label}
              </h2>
              <nav aria-label={t.jumpLabel} className="mt-4 flex flex-wrap gap-2">
                {board.templates.map((template) => (
                  <a
                    key={template.id}
                    href={`#${template.id}`}
                    className="rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:border-primary hover:text-primary"
                  >
                    {shortLabel(template, locale)}
                  </a>
                ))}
              </nav>
              <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {board.templates.map((template, index) => (
                  <ListCard key={template.id} template={template} locale={locale} t={t} index={index} />
                ))}
              </ul>
            </section>
          ))}
        </Container>
      )}
    </>
  );
}

/** " · English" after a title; nothing when it would repeat the title ("Science · Science"). */
function Subject({ item, locale }: { item: { title: string; subject: string }; locale: Locale }) {
  const label = subjectLabel(item.subject, locale);
  if (!label || label.toLowerCase() === item.title.toLowerCase()) return null;
  return <span className="text-subtle"> · {label}</span>;
}

/** "Class 10" or "Class 12 · Science (PCM)". */
function shortLabel(template: SetTemplateRecord, locale: Locale): string {
  const hindi = locale === "hi";
  const base = template.category.child || (hindi && template.nameHi ? template.nameHi : template.name);
  const variant = hindi && template.variantHi ? template.variantHi : template.variant;
  return variant ? `${base} · ${variant}` : base;
}

function ListCard({
  template,
  locale,
  t,
  index,
}: {
  template: SetTemplateRecord;
  locale: Locale;
  t: Dictionary["bookSets"];
  index: number;
}) {
  const hindi = locale === "hi";
  const name = hindi && template.nameHi ? template.nameHi : template.name;
  const variant = hindi && template.variantHi ? template.variantHi : template.variant;
  const notice = hindi && template.noticeHi ? template.noticeHi : template.notice;
  const core = template.items.filter((i) => i.core);
  const optional = template.items.filter((i) => !i.core);

  return (
    <li
      id={template.id}
      className="flex scroll-mt-24 flex-col rounded-3xl border border-border bg-surface p-6 shadow-card transition-shadow hover:shadow-elevated"
      data-reveal
      style={revealDelay(index)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {variant ? (
          <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-strong">
            {variant}
          </span>
        ) : (
          <span />
        )}
        {template.session ? (
          <span className="text-xs font-medium text-subtle">{fill(t.session, { session: template.session })}</span>
        ) : null}
      </div>
      <h3 lang={hindi && template.nameHi ? "hi" : "en"} className="mt-4 font-display text-xl leading-snug font-semibold tracking-[-0.01em] text-foreground">
        {name}
      </h3>
      <p className="mt-1 text-sm text-muted">{fill(t.books, { n: core.length })}</p>

      {notice ? (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-warning-soft px-3 py-2.5 text-sm leading-relaxed text-warning">
          <Icon name="lightbulb" className="mt-0.5 size-4 shrink-0" />
          <span>{notice}</span>
        </p>
      ) : null}

      <ul className="mt-4 space-y-2">
        {core.map((item) => (
          <li key={`${item.title}|${item.subject}`} className="flex items-start gap-2.5 text-sm">
            <Icon name="check_circle" className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <span lang="en" className="font-medium text-foreground">
                {item.title}
              </span>
              <Subject item={item} locale={locale} />
            </span>
          </li>
        ))}
      </ul>
      {optional.length > 0 ? (
        <>
          <p className="mt-4 text-xs font-semibold tracking-[0.08em] text-subtle uppercase">{t.optional}</p>
          <ul className="mt-2 space-y-1.5">
            {optional.map((item) => (
              <li key={`${item.title}|${item.subject}`} className="text-sm text-muted">
                <span lang="en">{item.title}</span>
                <Subject item={item} locale={locale} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </li>
  );
}
