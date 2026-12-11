import { cn } from "@/lib/cn";
import { isActiveNow, type UserPresence } from "@/types/admin";

import { formatDateTime, formatLastActive } from "../lib/format";

/** Pulsing green dot for live activity. */
export function LiveDot({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("relative inline-flex size-2 shrink-0", className)}>
      <span className="absolute inline-flex size-full rounded-full bg-success opacity-60 motion-safe:animate-ping" />
      <span className="relative inline-flex size-2 rounded-full bg-success" />
    </span>
  );
}

/**
 * "Active now" (app open, reported in the last 5 minutes), or when the student was last active:
 * "Just now", "12 min ago", "3 h 20 min ago", "Yesterday, 4:12 pm", "8 Dec, 4:12 pm", with the exact
 * IST date and time underneath.
 */
export function LastActive({ presence, now, compact = false }: { presence: UserPresence; now: number; compact?: boolean }) {
  if (isActiveNow(presence, now)) {
    return (
      <span className="flex flex-col leading-tight">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
          <LiveDot /> Active now
        </span>
        {compact ? null : <span className="mt-0.5 text-[11px] text-subtle">Using the app</span>}
      </span>
    );
  }
  if (!presence.lastSeen) return <span className="text-xs text-subtle">No activity yet</span>;
  return (
    <span className="flex flex-col leading-tight" title={formatDateTime(presence.lastSeen)}>
      <span className="text-sm whitespace-nowrap text-foreground">{formatLastActive(presence.lastSeen, now)}</span>
      {compact ? null : (
        <span className="mt-0.5 text-[11px] whitespace-nowrap text-subtle">{formatDateTime(presence.lastSeen)}</span>
      )}
    </span>
  );
}
