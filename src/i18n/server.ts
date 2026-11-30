import { notFound } from "next/navigation";
import { lang } from "next/root-params";

import { isLocale, type Locale } from "./config";
import { en } from "./dictionaries/en";
import { hi } from "./dictionaries/hi";
import type { Dictionary } from "./types";

/**
 * Server-side access to the current language. Server Components call these directly instead of
 * receiving the locale as a prop: the [lang] segment is a root parameter (see next/root-params).
 * Importing next/root-params makes the build fail if this file ends up in a Client Component.
 */

const dictionaries: Record<Locale, Dictionary> = { en, hi };

/** Locale of the current route. Anything other than a supported locale renders the 404 page. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}

/** All text for the current route's language. */
export async function getDictionary(): Promise<Dictionary> {
  return dictionaries[await getLocale()];
}

/** Text in a specific language, e.g. the language switcher's tooltip, which is written in the language it offers. */
export function dictionaryFor(locale: Locale): Dictionary {
  return dictionaries[locale];
}
