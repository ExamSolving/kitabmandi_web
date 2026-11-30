import { playStoreHref, type PlayStoreMedium } from "@/config/site";
import { getDictionary } from "@/i18n/server";
import { cn } from "@/lib/cn";

type PlayStoreBadgeProps = {
  /** Placement, recorded as the install referrer (utm_medium). */
  medium: PlayStoreMedium;
  size?: "md" | "lg";
  className?: string;
};

/**
 * "Get it on Google Play" badge drawn in HTML/SVG so it stays crisp and themable, with the
 * wording of Google's badge in each language ("इसे Google Play पर पाएं" in Hindi).
 * For strict brand-guideline use, this component can be swapped for Google's official badge artwork.
 */
export async function PlayStoreBadge({ medium, size = "md", className }: PlayStoreBadgeProps) {
  const { playBadge } = await getDictionary();

  return (
    <a
      href={playStoreHref(medium)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group inline-flex shrink-0 items-center gap-3 rounded-xl border border-[#a6a6a6] bg-black text-white shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-float active:translate-y-0",
        size === "lg" ? "h-14 pr-6 pl-4" : "h-12 pr-5 pl-3.5",
        className,
      )}
    >
      <PlayLogo className={size === "lg" ? "size-7" : "size-6"} />
      <span className="flex flex-col items-start leading-none">
        <span className={cn("font-medium tracking-[0.06em] uppercase", size === "lg" ? "text-[10.5px]" : "text-[9.5px]")}>
          {playBadge.getItOn}
        </span>
        <span className={cn("mt-1 font-semibold tracking-[-0.01em]", size === "lg" ? "text-[1.2rem]" : "text-[1.05rem]")}>
          {playBadge.store}
        </span>
      </span>
      <span className="sr-only">{playBadge.hint}</span>
    </a>
  );
}

function PlayLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 110" className={className} aria-hidden="true" focusable="false">
      <path fill="#4285F4" d="M10 4 60.4 55 10 106Z" />
      <path fill="#34A853" d="M10 4 73 42.25 60.4 55Z" />
      <path fill="#FBBC04" d="M73 42.25 94 55 73 67.75 60.4 55Z" />
      <path fill="#EA4335" d="M10 106 60.4 55 73 67.75Z" />
    </svg>
  );
}
