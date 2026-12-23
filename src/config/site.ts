import { THEME_COLORS } from "@/lib/theme";

/**
 * Brand, store and contact details in one place, shared by both languages.
 * Components, metadata, JSON-LD, the manifest and the legal pages all read from here,
 * so a change here (for example a new support address) updates the whole site.
 * Words shown to visitors (including the pre-filled WhatsApp message) are in src/i18n/dictionaries.
 */

const PLAY_STORE_PACKAGE_ID = "com.appvora.kitabmandi";

export const siteConfig = {
  name: "KitabMandi",
  /** App title exactly as it appears on Google Play (not translated). */
  appName: "KitabMandi - Buy & Sell Books",
  /** Brand slogan, shown in Hindi on every page. Page titles and descriptions live in src/i18n/dictionaries. */
  taglineHindi: "पुरानी किताबें बेचो, सस्ती किताबें खरीदो",

  publisher: {
    name: "Appvora Technologies",
    url: "https://www.appvora.in",
  },

  playStore: {
    packageId: PLAY_STORE_PACKAGE_ID,
    url: `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE_ID}`,
  },
  /** Set this when an iOS version is published; the site only shows Google Play until then. */
  appStoreUrl: null as string | null,
  /** From the app's Android build config (minSdk 23). */
  minAndroidVersion: "6.0",

  support: {
    /** Support address used in the app's Help and About screens. */
    email: "examsolvingofficial@gmail.com",
    /**
     * WhatsApp number from the app's Help screen, digits only with country code.
     * Powers the header button, the floating chat button and the footer link. Set to null to hide them all.
     */
    whatsapp: "916301995727" as string | null,
  },

  legal: {
    /** Shown on /privacy and /terms and used as lastModified in the sitemap. */
    lastUpdated: "2026-11-30",
    minimumAge: 13,
    copyrightYear: 2026,
  },

  colors: {
    brandGreen: "#1B5E20",
    paper: THEME_COLORS.light,
    night: THEME_COLORS.dark,
  },
} as const;

export type PlayStoreMedium =
  | "header"
  | "mobile-menu"
  | "hero"
  | "steps"
  | "download"
  | "qr"
  | "cta"
  | "exams"
  | "sets"
  | "footer";

/**
 * Google Play link tagged with an install referrer, so installs from each
 * placement show up under "website" in Play Console acquisition reports.
 * The QR code in `play-store-qr.tsx` encodes the `qr` variant — regenerate it if the URL changes.
 */
export function playStoreHref(medium: PlayStoreMedium): string {
  const url = new URL(siteConfig.playStore.url);
  url.searchParams.set(
    "referrer",
    new URLSearchParams({
      utm_source: "website",
      utm_medium: medium,
    }).toString(),
  );
  return url.toString();
}

/** WhatsApp click-to-chat link, optionally with a pre-filled message. */
export function whatsappHref(number: string, message?: string): string {
  return message
    ? `https://wa.me/${number}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${number}`;
}

export function mailtoHref(email: string, subject?: string): string {
  return subject
    ? `mailto:${email}?subject=${encodeURIComponent(subject)}`
    : `mailto:${email}`;
}
