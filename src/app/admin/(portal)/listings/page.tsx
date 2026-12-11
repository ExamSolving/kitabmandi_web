import type { Metadata } from "next";

import { ListingsView } from "@/features/admin/views/listings-view";

export const metadata: Metadata = { title: "Listings" };

export default function Page() {
  return <ListingsView />;
}
