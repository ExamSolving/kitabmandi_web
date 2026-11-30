import type { Metadata } from "next";

import { Benefits } from "@/components/sections/benefits";
import { Categories } from "@/components/sections/categories";
import { DownloadApp } from "@/components/sections/download-app";
import { FactsStrip } from "@/components/sections/facts-strip";
import { Faq } from "@/components/sections/faq";
import { Features } from "@/components/sections/features";
import { FinalCta } from "@/components/sections/final-cta";
import { Hero } from "@/components/sections/hero";
import { HowItWorks } from "@/components/sections/how-it-works";
import { Safety } from "@/components/sections/safety";
import { JsonLd } from "@/components/ui/json-ld";
import { RevealObserver } from "@/components/ui/reveal-observer";
import { getDictionary, getLocale } from "@/i18n/server";
import { pageMetadata } from "@/lib/metadata";
import { homeStructuredData } from "@/lib/structured-data";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({ path: "/" });
}

export default async function HomePage() {
  const locale = await getLocale();
  const dict = await getDictionary();

  return (
    <>
      <Hero />
      <FactsStrip />
      <Categories />
      <Features />
      <HowItWorks />
      <Safety />
      <Benefits />
      <DownloadApp />
      <Faq />
      <FinalCta />
      {/* Last in the page so its effect runs only after every section above has hydrated. */}
      <RevealObserver />
      <JsonLd data={homeStructuredData(locale, dict)} />
    </>
  );
}
