import type { Metadata } from "next";

import { ExamsView } from "@/features/admin/views/exams-view";

export const metadata: Metadata = { title: "Exam calendar" };

export default function Page() {
  return <ExamsView />;
}
