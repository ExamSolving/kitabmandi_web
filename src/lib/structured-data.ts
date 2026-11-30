import { siteConfig } from "@/config/site";
import { localeSettings, localizePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";

import { absoluteUrl } from "./site-url";

/** One organisation across both languages. */
const organizationId = absoluteUrl("/#organization");

/** Organization + WebSite, rendered once in the root layout. */
export function siteStructuredData(locale: Locale, dict: Dictionary) {
  const home = absoluteUrl(localizePath(locale));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: siteConfig.name,
        url: home,
        logo: absoluteUrl("/icons/icon-512.png"),
        email: siteConfig.support.email,
        sameAs: [siteConfig.playStore.url],
        parentOrganization: {
          "@type": "Organization",
          name: siteConfig.publisher.name,
          url: siteConfig.publisher.url,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${home}#website`,
        url: home,
        name: siteConfig.name,
        description: dict.meta.description,
        inLanguage: localeSettings[locale].htmlLang,
        publisher: { "@id": organizationId },
      },
    ],
  };
}

/** The Android app and the FAQ, rendered on the home page. No ratings: none are claimed. */
export function homeStructuredData(locale: Locale, dict: Dictionary) {
  const home = absoluteUrl(localizePath(locale));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MobileApplication",
        "@id": `${home}#app`,
        name: siteConfig.appName,
        alternateName: siteConfig.name,
        description: dict.meta.description,
        url: home,
        image: absoluteUrl("/icons/icon-512.png"),
        applicationCategory: "ShoppingApplication",
        operatingSystem: `Android ${siteConfig.minAndroidVersion}+`,
        inLanguage: ["en", "hi"],
        installUrl: siteConfig.playStore.url,
        downloadUrl: siteConfig.playStore.url,
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
        publisher: { "@id": organizationId },
      },
      {
        "@type": "FAQPage",
        "@id": `${home}#faq`,
        inLanguage: localeSettings[locale].htmlLang,
        mainEntity: dict.faq.items.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };
}
