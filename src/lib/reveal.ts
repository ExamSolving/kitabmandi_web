import type { CSSProperties } from "react";

/** Staggers [data-reveal] items: returns the --reveal-delay custom property for the given position. */
export function revealDelay(index: number, stepMs = 70, maxSteps = 4): CSSProperties {
  return { "--reveal-delay": `${Math.min(index, maxSteps) * stepMs}ms` } as CSSProperties;
}
