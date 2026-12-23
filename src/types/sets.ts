import type { StudyCategory } from "./study";

/**
 * Complete Sets — shared by the admin portal and the public website.
 *
 * Firestore shapes:
 *
 *   set_templates/{id}  = { name, nameHi, variant, variantHi, category: StudyCategory, session,
 *                           notice, noticeHi, items: SetTemplateItem[], active, order, updatedAt, … }
 *                         The standard book list of a class or course (one per stream). Written
 *                         only by the portal; the app reads active ones.
 *   app_config/sets     = { mode: "auto" | "on" | "off", start: "MM-DD", end: "MM-DD" }
 *                         When the app promotes sets on Home ("book season").
 *   listings/{id}.isSet = true, listings/{id}.set = ListingSetInfo
 *                         A listing that sells several books together (written by the app).
 */

export interface SetTemplateItem {
  title: string;
  /** "English", "Mathematics" …; "" for items the seller typed. */
  subject: string;
  /** Part of the standard list: a set without it is not "complete". */
  core: boolean;
}

export interface SetTemplateRecord {
  id: string;
  name: string;
  nameHi: string;
  /** Stream or course ("Science (PCM)"); "" when the class has one list. */
  variant: string;
  variantHi: string;
  category: StudyCategory;
  /** Academic session of the list, "2026-27". */
  session: string;
  /** Shown to sellers and buyers (e.g. "New NCERT books from 2027-28"). */
  notice: string;
  noticeHi: string;
  items: SetTemplateItem[];
  order: number;
}

export const SET_SEASON_MODES = ["auto", "on", "off"] as const;
export type SetSeasonMode = (typeof SET_SEASON_MODES)[number];

export interface SetSeasonConfig {
  mode: SetSeasonMode;
  /** "MM-DD", India time. */
  start: string;
  end: string;
}

export interface ListingSetInfo {
  templateId: string;
  name: string;
  session: string;
  items: SetTemplateItem[];
  missing: Array<{ title: string; subject: string }>;
  count: number;
  complete: boolean;
}

export const SET_MAX_ITEMS = 40;
