/**
 * "My Class / My Exam" and the exam calendar — shared by the admin portal and the public website.
 *
 * Firestore shapes (written by the app and by the portal respectively):
 *
 *   users/{uid}.study = { track, focus: StudyCategory, examIds: string[], version, updatedAt }
 *   exams/{examId}    = { name, nameHi, shortName, date: "YYYY-MM-DD", endDate, tentative, note,
 *                         noteHi, sourceUrl, category: StudyCategory, active, order, updatedAt, … }
 *
 * Exam dates are calendar days, not instants: an exam is on the same day wherever you are.
 */

export const STUDY_TRACKS = ["school", "college", "exam"] as const;
export type StudyTrack = (typeof STUDY_TRACKS)[number];

/** A place in the app's category tree (ids are the app's, names as shown in the app). */
export interface StudyCategory {
  mainId: string;
  subId: string;
  childId: string;
  main: string;
  sub: string;
  child: string;
}

/** What a student told the app they study (users/{uid}.study). */
export interface StudyProfileInfo {
  track: StudyTrack;
  focus: StudyCategory;
  examIds: string[];
  updatedAt: string | null;
}

/** One exam calendar entry as students see it. */
export interface ExamRecord {
  id: string;
  name: string;
  nameHi: string;
  shortName: string;
  /** First exam day, "YYYY-MM-DD". */
  date: string;
  /** Last exam day for multi-day exams, "YYYY-MM-DD", or null. */
  endDate: string | null;
  /** The date is expected, not announced. The app softens its reminders for these. */
  tentative: boolean;
  note: string;
  noteHi: string;
  /** Official website where students can check the schedule. */
  sourceUrl: string;
  category: StudyCategory;
}
