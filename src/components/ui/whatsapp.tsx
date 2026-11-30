import { siteConfig, whatsappHref } from "@/config/site";
import { getDictionary } from "@/i18n/server";
import type { Dictionary } from "@/i18n/types";
import { cn } from "@/lib/cn";

import { Icon } from "./icon";
import { iconButtonShape } from "./icon-button";

/**
 * WhatsApp entry points. The chat opens with a greeting in the page's language.
 * Each renders nothing when no number is configured in siteConfig.support.
 */

/** Click-to-chat link with the pre-filled message, or null when WhatsApp is turned off. */
export function whatsappChatHref(dict: Dictionary): string | null {
  const { whatsapp } = siteConfig.support;
  return whatsapp ? whatsappHref(whatsapp, dict.whatsapp.message) : null;
}

/** Round icon button for the header. `className` sets its display (default inline-flex). */
export async function WhatsAppIconButton({ className }: { className?: string }) {
  const dict = await getDictionary();
  const href = whatsappChatHref(dict);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={dict.whatsapp.accessibleName}
      title={dict.whatsapp.chat}
      className={cn(
        iconButtonShape,
        className ?? "inline-flex",
        "border-border text-[#1a9e4b] hover:border-[#25d366] hover:bg-[#25d366] hover:text-white dark:text-[#25d366] dark:hover:text-white",
      )}
    >
      <Icon name="whatsapp" className="size-[18px] sm:size-5" />
    </a>
  );
}

/** Labelled button, used in the mobile menu. */
export async function WhatsAppChatButton({ className }: { className?: string }) {
  const dict = await getDictionary();
  const href = whatsappChatHref(dict);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex h-12 items-center gap-2.5 rounded-xl border border-[#25d366]/60 bg-surface px-4 text-sm font-semibold text-foreground transition-colors hover:bg-[#25d366]/10",
        className,
      )}
    >
      <Icon name="whatsapp" className="size-5 text-[#1a9e4b] dark:text-[#25d366]" />
      {dict.whatsapp.chat}
      <span className="sr-only">{dict.common.opensInNewTab}</span>
    </a>
  );
}

/** Floating chat button, fixed to the bottom-right corner of every page. */
export async function WhatsAppFab() {
  const dict = await getDictionary();
  const href = whatsappChatHref(dict);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={dict.whatsapp.accessibleName}
      className="group fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex items-center rounded-full motion-safe:animate-pop motion-safe:[animation-delay:800ms] sm:right-6 sm:bottom-6"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none mr-3 hidden translate-x-2 rounded-full bg-foreground px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-background opacity-0 shadow-float transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sm:block"
      >
        {dict.whatsapp.fabTooltip}
      </span>
      <span className="relative grid size-14 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_14px_30px_-10px_rgb(18_140_126/0.65)] ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
        <span aria-hidden="true" className="absolute inset-0 rounded-full bg-[#25d366] motion-safe:animate-attention" />
        <Icon name="whatsapp" className="relative size-7" />
      </span>
    </a>
  );
}
