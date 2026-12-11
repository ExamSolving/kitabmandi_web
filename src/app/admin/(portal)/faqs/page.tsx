import type { Metadata } from "next";

import { FaqsView } from "@/features/admin/views/faqs-view";

export const metadata: Metadata = { title: "Help Centre FAQs" };

export default function Page() {
  return <FaqsView />;
}
