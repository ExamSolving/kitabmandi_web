import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type PhoneFrameProps = {
  /** Describes the screen for assistive tech; the frame is exposed as a single image. */
  label: string;
  children: ReactNode;
  className?: string;
};

/**
 * Android-style device frame (punch-hole camera, side keys). The screen is a size container,
 * so mockups inside can size themselves in container units. Set the screen width with --phone-w (default 18rem).
 */
export function PhoneFrame({ label, children, className }: PhoneFrameProps) {
  return (
    <div role="img" aria-label={label} className={cn("relative", className)}>
      <div className="relative rounded-[2.85rem] bg-[linear-gradient(150deg,#353d38,#141917_55%,#0b0f0d)] p-[9px] shadow-elevated ring-1 ring-black/25">
        <span aria-hidden="true" className="absolute top-[21%] -right-[3px] h-14 w-[3px] rounded-r-sm bg-[#2a312d]" />
        <span aria-hidden="true" className="absolute top-[33%] -right-[3px] h-9 w-[3px] rounded-r-sm bg-[#2a312d]" />
        <div className="relative aspect-[360/780] w-[var(--phone-w,18rem)] overflow-hidden rounded-[2.3rem] bg-[#f3f5f9] [container-type:inline-size] dark:bg-[#0e1117]">
          {children}
          <span
            aria-hidden="true"
            className="absolute top-[1.2%] left-1/2 z-10 aspect-square w-[3.3%] -translate-x-1/2 rounded-full bg-[#0a0c0b] ring-[1.5px] ring-[#22282a]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 rounded-[2.3rem] bg-[linear-gradient(115deg,rgb(255_255_255/0.08),transparent_32%)]"
          />
        </div>
      </div>
    </div>
  );
}
