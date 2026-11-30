"use client";

import { useEffect } from "react";

/**
 * Fades in [data-reveal] elements as they scroll into view, using one shared IntersectionObserver.
 * The observer's first report decides: elements already on screen are left alone (no flicker),
 * elements below the fold are hidden until they scroll in. No layout is forced, and without
 * JavaScript every element simply stays visible.
 *
 * Render it at the end of a page (not in a layout): its effect must run after the page's
 * elements have hydrated, or the attributes it adds would cause a hydration mismatch.
 */
export function RevealObserver() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const reported = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!reported.has(target)) {
            reported.add(target);
            if (isIntersecting) {
              observer.unobserve(target);
            } else {
              target.setAttribute("data-reveal-pending", "");
            }
            continue;
          }
          if (isIntersecting) {
            target.setAttribute("data-revealed", "");
            observer.unobserve(target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );

    for (const element of document.querySelectorAll("[data-reveal]:not([data-revealed])")) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, []);

  return null;
}
