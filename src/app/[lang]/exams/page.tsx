import type { Metadata } from "next";

import { ExamCalendar } from "@/components/exams/exam-calendar";
import { RevealObserver } from "@/components/ui/reveal-observer";
import { getDictionary } from "@/i18n/server";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { exams } = await getDictionary();
  return pageMetadata({ title: exams.metaTitle, description: exams.metaDescription, path: "/exams" });
}

/** Public exam calendar: the same dates the app counts down to, managed on the portal's Exam calendar page. */
export default function ExamsPage() {
  return (
    <>
      <ExamCalendar />
      <RevealObserver />
    </>
  );
}
