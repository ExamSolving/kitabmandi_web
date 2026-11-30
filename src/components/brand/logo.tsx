import Image from "next/image";
import Link from "next/link";

import markImage from "@/assets/brand/kitabmandi-mark.png";
import { cn } from "@/lib/cn";

type LogoProps = {
  /** Home page of the current language. */
  href: string;
  /** Accessible name of the link, e.g. "KitabMandi home". */
  label: string;
  className?: string;
  /** "deep" renders a light wordmark for dark brand backgrounds. */
  tone?: "default" | "deep";
  /** Header use: below 360px (rare, very small phones) only the mark shows, keeping the bar on one line. */
  condensed?: boolean;
};

/**
 * The stall-and-book mark from the app icon plus a live-text wordmark ("Kitab" green, "Mandi" saffron).
 * The saffron is a shade darker than the logo artwork so the wordmark meets WCAG contrast on cream.
 */
export function Logo({ href, label, className, tone = "default", condensed = false }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn("inline-flex shrink-0 items-center gap-2 rounded-lg sm:gap-2.5", className)}
    >
      <Image
        src={markImage}
        alt=""
        sizes="38px"
        className="size-[34px] sm:size-[38px]"
        loading="eager"
      />
      <Wordmark tone={tone} className={cn("text-[1.18rem] sm:text-[1.42rem]", condensed && "max-[359px]:hidden")} />
    </Link>
  );
}

export function Wordmark({ tone = "default", className }: { tone?: "default" | "deep"; className?: string }) {
  return (
    // Always the Latin wordmark in Fraunces, whatever the page language.
    <span lang="en" className={cn("font-brand leading-none font-bold tracking-[-0.02em]", className)} aria-hidden="true">
      <span className={tone === "deep" ? "text-deep-foreground" : "text-[#1b5e20] dark:text-[#e9efe9]"}>Kitab</span>
      <span className="text-[#d46500] dark:text-[#ffa040]">Mandi</span>
    </span>
  );
}
