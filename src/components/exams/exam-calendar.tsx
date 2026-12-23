import Link from "next/link";

import { DaysLeft, type DaysLeftLabels } from "@/components/exams/days-left";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { PlayStoreBadge } from "@/components/ui/play-store-badge";
import { localizePath, type Locale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/server";
import type { Dictionary } from "@/i18n/types";
import { getPublicExams } from "@/lib/exams.server";
import { formatExamRange } from "@/lib/format";
import { revealDelay } from "@/lib/reveal";
import type { ExamRecord } from "@/types/study";

type GroupId = keyof Dictionary["exams"]["groups"];
const GROUP_ORDER: readonly GroupId[] = ["boards", "entrance", "jobs", "college"];

function groupOf(exam: ExamRecord): GroupId {
  if (exam.category.mainId === "school_books") return "boards";
  if (exam.category.mainId === "college_books") return "college";
  if (exam.category.subId === "ce_govt_jobs" || exam.category.subId === "ce_teaching") return "jobs";
  return "entrance";
}

/** The public exam calendar: every upcoming exam from the portal, grouped, with a live countdown. */
export async function ExamCalendar() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const t = dict.exams;
  const exams = await getPublicExams();
  const labels: DaysLeftLabels = {
    daysLeft: t.daysLeft,
    tomorrow: t.tomorrow,
    today: t.today,
    ongoing: t.ongoing,
    finished: t.finished,
  };
  const groups = GROUP_ORDER.map((id) => ({ id, exams: exams.filter((exam) => groupOf(exam) === id) })).filter(
    (group) => group.exams.length > 0,
  );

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
            <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Icon name="notifications_active" className="size-6" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold tracking-[-0.01em] text-foreground">{t.appTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t.appText}</p>
            <PlayStoreBadge medium="exams" className="mt-5" />
          </aside>
        </Container>
      </header>

      {groups.length === 0 ? (
        <Container className="py-20 text-center">
          <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon name="event_repeat" className="size-7" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold">{t.emptyTitle}</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted">{t.emptyText}</p>
        </Container>
      ) : (
        <Container className="space-y-16 py-16 sm:py-20">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`exams-${group.id}`}>
              <h2
                id={`exams-${group.id}`}
                className="font-display text-[clamp(1.5rem,1.2rem+1vw,2rem)] font-semibold tracking-[-0.02em] text-foreground"
              >
                {t.groups[group.id]}
              </h2>
              <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.exams.map((exam, index) => (
                  <ExamCard
                    key={exam.id}
                    exam={exam}
                    locale={locale}
                    labels={labels}
                    t={t}
                    opensInNewTab={dict.common.opensInNewTab}
                    index={index}
                  />
                ))}
              </ul>
            </section>
          ))}
        </Container>
      )}
    </>
  );
}

function ExamCard({
  exam,
  locale,
  labels,
  t,
  opensInNewTab,
  index,
}: {
  exam: ExamRecord;
  locale: Locale;
  labels: DaysLeftLabels;
  t: Dictionary["exams"];
  opensInNewTab: string;
  index: number;
}) {
  const hindi = locale === "hi";
  const name = hindi && exam.nameHi ? exam.nameHi : exam.name;
  const note = hindi && exam.noteHi ? exam.noteHi : exam.note;
  // The board or exam family ("CBSE", "Engineering Entrance"); the title already names the exam.
  const chip = exam.category.sub;

  return (
    <li
      className="flex flex-col rounded-3xl border border-border bg-surface p-6 shadow-card transition-shadow hover:shadow-elevated"
      data-reveal
      style={revealDelay(index)}
    >
      <div className="flex items-start justify-between gap-3">
        {chip ? (
          <span lang="en" className="inline-flex items-center rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted">
            {chip}
          </span>
        ) : (
          <span />
        )}
        <DaysLeft date={exam.date} endDate={exam.endDate} labels={labels} />
      </div>
      <h3 lang={hindi && exam.nameHi ? "hi" : "en"} className="mt-4 font-display text-xl leading-snug font-semibold tracking-[-0.01em] text-foreground">
        {name}
      </h3>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        <Icon name="event_repeat" className="size-4 text-primary" />
        <time dateTime={exam.date}>{formatExamRange(exam.date, exam.endDate, locale)}</time>
        {exam.tentative ? (
          <span title={t.tentativeHint} className="rounded-md bg-warning-soft px-1.5 py-0.5 text-[11px] font-semibold text-warning">
            {t.tentative}
            <span className="sr-only">: {t.tentativeHint}</span>
          </span>
        ) : null}
      </p>
      {note ? <p className="mt-3 text-sm leading-relaxed text-muted">{note}</p> : null}
      {exam.sourceUrl ? (
        <a
          href={exam.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-medium text-primary hover:underline"
        >
          {t.official}
          <Icon name="north_east" className="size-4" />
          <span className="sr-only">{opensInNewTab}</span>
        </a>
      ) : null}
    </li>
  );
}
