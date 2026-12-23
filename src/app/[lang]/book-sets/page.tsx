import type { Metadata } from "next";

import { BookLists } from "@/components/sets/book-lists";
import { RevealObserver } from "@/components/ui/reveal-observer";
import { getDictionary } from "@/i18n/server";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { bookSets } = await getDictionary();
  return pageMetadata({ title: bookSets.metaTitle, description: bookSets.metaDescription, path: "/book-sets" });
}

/** Public book lists per class: the same lists the app's complete sets start from (portal: Book sets). */
export default function BookSetsPage() {
  return (
    <>
      <BookLists />
      <RevealObserver />
    </>
  );
}
