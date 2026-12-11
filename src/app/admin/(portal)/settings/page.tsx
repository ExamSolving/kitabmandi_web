import type { Metadata } from "next";

import { SettingsView } from "@/features/admin/views/settings-view";

export const metadata: Metadata = { title: "App & ads" };

export default function Page() {
  return <SettingsView />;
}
