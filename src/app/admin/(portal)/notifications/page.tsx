import type { Metadata } from "next";
import { Suspense } from "react";

import { NotificationsView } from "@/features/admin/views/notifications-view";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <NotificationsView />
    </Suspense>
  );
}
