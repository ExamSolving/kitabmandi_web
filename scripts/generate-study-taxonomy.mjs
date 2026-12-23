#!/usr/bin/env node
/**
 * Regenerates src/config/study-taxonomy.ts from the app's category tree, so the portal and the
 * website use exactly the app's category ids for "My Class / My Exam" and the exam calendar.
 *
 *   node scripts/generate-study-taxonomy.mjs ../KitabMandi/assets/data/categories.json
 *
 * Run it whenever the app's categories.json changes, then commit the result.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = process.argv[2];
if (!source) {
  console.error("Usage: node scripts/generate-study-taxonomy.mjs <path to KitabMandi/assets/data/categories.json>");
  process.exit(1);
}

const TRACKS = { school_books: "school", college_books: "college", competitive_exams: "exam" };
const q = (value) => JSON.stringify(value);

const { categories } = JSON.parse(readFileSync(resolve(source), "utf8"));
const lines = [
  "/**",
  " * The study part of the app's category tree: School Books, College Books and Competitive Exams.",
  ' * These are what a student can pick as "My Class / My Exam" in the app, and what an exam-calendar',
  " * entry belongs to. Ids are the app's ids, so the portal, the website and the app all match.",
  " *",
  " * GENERATED from KitabMandi/assets/data/categories.json — do not edit by hand. When the app's",
  " * categories change, regenerate it with `node scripts/generate-study-taxonomy.mjs <path to categories.json>`.",
  " */",
  "",
  'import type { StudyTrack } from "@/types/study";',
  "",
  "export interface TaxonomyChild {",
  "  id: string;",
  "  name: string;",
  "}",
  "",
  "export interface TaxonomySub {",
  "  id: string;",
  "  name: string;",
  "  children: readonly TaxonomyChild[];",
  "}",
  "",
  "export interface TaxonomyMain {",
  "  id: string;",
  "  name: string;",
  "  track: StudyTrack;",
  "  subs: readonly TaxonomySub[];",
  "}",
  "",
  "export const STUDY_TAXONOMY: readonly TaxonomyMain[] = [",
];

let subs = 0;
for (const main of categories) {
  const track = TRACKS[main.id];
  if (!track) continue;
  lines.push("  {", `    id: ${q(main.id)},`, `    name: ${q(main.name)},`, `    track: ${q(track)},`, "    subs: [");
  for (const sub of main.subcategories ?? []) {
    subs++;
    const children = (sub.children ?? []).map((c) => `{ id: ${q(c.id)}, name: ${q(c.name)} }`).join(", ");
    lines.push("      {", `        id: ${q(sub.id)},`, `        name: ${q(sub.name)},`, `        children: [${children}],`, "      },");
  }
  lines.push("    ],", "  },");
}
lines.push("];", "");

const target = resolve(dirname(fileURLToPath(import.meta.url)), "../src/config/study-taxonomy.ts");
writeFileSync(target, lines.join("\n"));
console.log(`Wrote ${target} (${subs} sub-categories).`);
