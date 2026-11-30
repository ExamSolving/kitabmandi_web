import localFont from "next/font/local";

/**
 * Self-hosted fonts (SIL Open Font License, see src/assets/fonts/OFL-*.txt).
 *
 * - Fraunces: display serif echoing the KitabMandi wordmark. Variable weight, with the optical
 *   size axis fixed at 72 (display cut) to halve the file to ~37 KB. The Latin subset has no ₹,
 *   so a tiny rupee-only face is layered in front of it.
 * - Poppins: the app's own UI font, Latin subset plus ₹, used for body text and the phone mockup.
 * - Poppins Devanagari: the app's Hindi font, see devanagariFontFiles below.
 */
export const fontDisplay = localFont({
  src: "../assets/fonts/fraunces-latin-wght.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-fraunces",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  fallback: ["Georgia", "Cambria", "Times New Roman", "serif"],
});

/** Only covers U+20B9, so browsers download it only on pages that show a ₹ price in the display face. */
export const fontDisplayRupee = localFont({
  src: "../assets/fonts/fraunces-rupee-wght.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-fraunces-rupee",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B9" }],
});

export const fontSans = localFont({
  src: [
    { path: "../assets/fonts/poppins-latin-400.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/poppins-latin-500.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/poppins-latin-600.woff2", weight: "600", style: "normal" },
    { path: "../assets/fonts/poppins-latin-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
  adjustFontFallback: "Arial",
  fallback: [
    "system-ui",
    "Segoe UI",
    "Roboto",
    "Noto Sans Devanagari",
    "Kohinoor Devanagari",
    "Nirmala UI",
    "sans-serif",
  ],
});

export const fontVariables = [fontSans.variable, fontDisplay.variable, fontDisplayRupee.variable].join(" ");

/**
 * Poppins Devanagari, the app's Hindi font, for all text on the Hindi pages.
 * Declared with @font-face in globals.css (Devanagari characters only) and served from public/fonts,
 * so the Hindi layout can preload it while English pages never download it. The few Hindi words on
 * English pages (the tagline, "हि") use the system's Devanagari font.
 * If you replace a file, give it a new name: /fonts is cached as immutable (next.config.ts).
 */
export const devanagariFontFiles = [
  "/fonts/poppins-devanagari-400.woff2",
  "/fonts/poppins-devanagari-600.woff2",
] as const;
