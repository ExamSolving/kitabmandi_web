import type { LegalNavId, MainNavId } from "@/i18n/types";

/**
 * Site navigation. Paths are written without the language prefix ("/#faq");
 * components add it with localizePath(). Labels come from the dictionaries (nav.main / nav.legal).
 * Section anchors use "/#id" so they also work from the legal pages.
 */
export const mainNav: ReadonlyArray<{ id: MainNavId; href: string }> = [
  { id: "categories", href: "/#categories" },
  { id: "features", href: "/#features" },
  { id: "howItWorks", href: "/#how-it-works" },
  { id: "safety", href: "/#safety" },
  { id: "faq", href: "/#faq" },
];

export const legalNav: ReadonlyArray<{ id: LegalNavId; href: string }> = [
  { id: "privacy", href: "/privacy" },
  { id: "terms", href: "/terms" },
  { id: "deleteAccount", href: "/privacy#delete-account" },
];

/** Pages listed in the sitemap, once for each language. */
export const sitePages = [
  { path: "/", changeFrequency: "monthly", priority: 1 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.4 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.4 },
  { path: "/exams", changeFrequency: "weekly", priority: 0.7 },
  { path: "/book-sets", changeFrequency: "weekly", priority: 0.7 },
] as const;
