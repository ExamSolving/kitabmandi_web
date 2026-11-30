import type { Metadata } from "next";

import { LegalPage } from "@/components/legal/legal-page";
import { getDictionary } from "@/i18n/server";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { legal } = await getDictionary();
  return pageMetadata({ title: legal.privacy.title, description: legal.privacy.description, path: "/privacy" });
}

export default async function PrivacyPage() {
  const { legal } = await getDictionary();
  return <LegalPage document={legal.privacy} path="/privacy" />;
}
