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

const examDates = new Map<Locale, Intl.DateTimeFormat>();

/**
 * Exam days ("2027-01-22", optional last day) in the page's language:
 * "22 January 2027", "22–30 January 2027", "9 February – 8 April 2027".
 */
export function formatExamRange(date: string, endDate: string | null, locale: Locale): string {
  let formatter = examDates.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(localeSettings[locale].intl, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    examDates.set(locale, formatter);
  }
  const start = new Date(`${date}T00:00:00Z`);
  if (!endDate) return formatter.format(start);
  return formatter.formatRange(start, new Date(`${endDate}T00:00:00Z`));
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
