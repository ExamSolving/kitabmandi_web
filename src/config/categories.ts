import type { IconName } from "@/components/ui/icon";
import type { CategoryId } from "@/i18n/types";

/**
 * The app's ten top-level categories (assets/data/categories.json), in the app's order,
 * with the icons the app uses for them. Names and examples are in the dictionaries.
 */
export const categoryIcons: Record<CategoryId, IconName> = {
  school: "school",
  college: "auto_stories",
  competitive: "workspace_premium",
  notes: "sticky_note_2",
  reference: "menu_book",
  children: "auto_fix_high",
  magazines: "newspaper",
  stationery: "draw",
  electronics: "laptop_mac",
  others: "category",
};

export const categoryIds = Object.keys(categoryIcons) as CategoryId[];
