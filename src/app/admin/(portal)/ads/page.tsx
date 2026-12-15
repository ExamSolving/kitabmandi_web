import type { Metadata } from "next";

import { AdsView } from "@/features/admin/views/ads-view";

export const metadata: Metadata = { title: "Ads" };

export default function Page() {
  return <AdsView />;
}
