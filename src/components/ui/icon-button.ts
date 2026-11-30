/**
 * Round icon buttons in the header (theme, WhatsApp, menu).
 * Shape and colour are separate so variants never fight over the same CSS property;
 * add a display class (e.g. inline-flex) where the button is used.
 */
export const iconButtonShape =
  "size-9 shrink-0 items-center justify-center rounded-full border bg-surface transition-colors sm:size-10";

export const iconButtonNeutral = "border-border text-foreground hover:border-primary hover:text-primary";
