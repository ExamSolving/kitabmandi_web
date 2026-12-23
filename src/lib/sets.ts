import type { SetSeasonConfig } from "@/types/sets";

/** Same defaults as the app (SetSeason.fallback). */
export const DEFAULT_SET_SEASON: SetSeasonConfig = { mode: "auto", start: "02-15", end: "07-15" };

const MONTH_DAY = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function isMonthDay(value: string): boolean {
  return MONTH_DAY.test(value);
}

/** Is book season on at `now`, judged by the calendar day in India (same rule as the app)? */
export function setSeasonActive(season: SetSeasonConfig, now = new Date()): boolean {
  if (season.mode === "on") return true;
  if (season.mode === "off") return false;
  const ist = new Date(now.getTime() + 330 * 60_000);
  const today = (ist.getUTCMonth() + 1) * 100 + ist.getUTCDate();
  const md = (v: string) => Number(v.slice(0, 2)) * 100 + Number(v.slice(3));
  const a = md(season.start);
  const b = md(season.end);
  return a <= b ? today >= a && today <= b : today >= a || today <= b;
}

/** "15 Feb" for "02-15". */
export function formatMonthDay(value: string, locale: "en" | "hi" = "en"): string {
  if (!isMonthDay(value)) return value;
  const date = new Date(Date.UTC(2001, Number(value.slice(0, 2)) - 1, Number(value.slice(3))));
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(date);
}

/** Hindi names of the subjects in the default lists (others are shown as written). Mirrors the app. */
const SUBJECT_HI: Record<string, string> = {
  english: "अंग्रेज़ी",
  hindi: "हिंदी",
  sanskrit: "संस्कृत",
  urdu: "उर्दू",
  mathematics: "गणित",
  maths: "गणित",
  science: "विज्ञान",
  "social science": "सामाजिक विज्ञान",
  "the world around us": "हमारे आस-पास की दुनिया",
  evs: "पर्यावरण अध्ययन",
  physics: "भौतिकी",
  chemistry: "रसायन विज्ञान",
  biology: "जीव विज्ञान",
  accountancy: "लेखाशास्त्र",
  "business studies": "व्यवसाय अध्ययन",
  economics: "अर्थशास्त्र",
  history: "इतिहास",
  geography: "भूगोल",
  "political science": "राजनीति विज्ञान",
  sociology: "समाजशास्त्र",
  psychology: "मनोविज्ञान",
  "computer science": "कंप्यूटर विज्ञान",
  "informatics practices": "सूचना विज्ञान अभ्यास",
  arts: "कला",
  "physical education": "शारीरिक शिक्षा",
  "vocational education": "व्यावसायिक शिक्षा",
};

export function subjectLabel(subject: string, locale: "en" | "hi"): string {
  if (locale !== "hi") return subject;
  return SUBJECT_HI[subject.trim().toLowerCase()] ?? subject;
}

/** "cbse-class-10-science-pcm" from a name and variant. */
export function setTemplateSlug(name: string, variant = ""): string {
  return `${name} ${variant}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
