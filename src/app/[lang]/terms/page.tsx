import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";
import { getDictionary } from "@/i18n/server";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { legal } = await getDictionary();
  return pageMetadata({ title: legal.terms.title, description: legal.terms.description, path: "/terms" });
}

export default async function TermsPage() {
  const { legal } = await getDictionary();
  return <LegalPage document={legal.terms} path="/terms" />;
}
