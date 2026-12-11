import type { Metadata } from "next";
import { Suspense } from "react";

import { TicketsView } from "@/features/admin/views/tickets-view";

export const metadata: Metadata = { title: "Support tickets" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <TicketsView />
    </Suspense>
  );
}
