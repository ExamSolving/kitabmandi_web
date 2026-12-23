import type { Metadata } from "next";

import { BookSetsView } from "@/features/admin/views/book-sets-view";

export const metadata: Metadata = { title: "Book sets" };

export default function Page() {
  return <BookSetsView />;
}
