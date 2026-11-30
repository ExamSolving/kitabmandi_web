import { Fragment } from "react";

import type { Highlighted } from "@/i18n/types";
import { cn } from "@/lib/cn";

/** Renders dictionary text, drawing the highlighter stroke behind its { mark } phrases. */
export function HighlightedText({ text }: { text: Highlighted }) {
  return text.map((part, index) =>
    typeof part === "string" ? (
      <Fragment key={index}>{part}</Fragment>
    ) : (
      <span key={index} className={cn("marker", part.nowrap && "whitespace-nowrap")}>
        {part.mark}
      </span>
    ),
  );
}
