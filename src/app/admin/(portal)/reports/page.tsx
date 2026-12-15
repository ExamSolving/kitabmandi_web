import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportsView } from "@/features/admin/views/reports-view";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ReportsView />
    </Suspense>
  );
}
