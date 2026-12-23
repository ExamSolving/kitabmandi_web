import type { Metadata } from "next";
import { Suspense } from "react";

import { RequestsView } from "@/features/admin/views/requests-view";

export const metadata: Metadata = { title: "Book requests" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <RequestsView />
    </Suspense>
  );
}
