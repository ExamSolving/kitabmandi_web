import type { Metadata } from "next";

import { SettingsView } from "@/features/admin/views/settings-view";

export const metadata: Metadata = { title: "App update" };

export default function Page() {
  return <SettingsView />;
}
