import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { en } from "@/i18n/dictionaries/en";

/** Web app manifest. There is one per site, so it uses the default language; start_url "/" opens in the visitor's language. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name} — Buy & sell used books`,
    short_name: siteConfig.name,
    description: en.meta.description,
    lang: "en-IN",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: siteConfig.colors.paper,
    theme_color: siteConfig.colors.brandGreen,
    categories: ["shopping", "education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Points Android to the native app on Google Play.
    related_applications: [{ platform: "play", url: siteConfig.playStore.url, id: siteConfig.playStore.packageId }],
    prefer_related_applications: false,
  };
}
