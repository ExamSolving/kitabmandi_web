import { localeSettings, type Locale } from "@/i18n/config";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** ₹ with Indian digit grouping, e.g. 125000 → "₹1,25,000" (the app's price format, in both languages). */
export function formatInr(amount: number): string {
  return inr.format(amount);
}

const longDates = new Map<Locale, Intl.DateTimeFormat>();

/** "2026-11-30" → "30 November 2026" in English, "30 नवंबर 2026" in Hindi. */
export function formatIsoDate(isoDate: string, locale: Locale): string {
  let formatter = longDates.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(localeSettings[locale].intl, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
    longDates.set(locale, formatter);
  }
  return formatter.format(new Date(`${isoDate}T00:00:00+05:30`));
}
