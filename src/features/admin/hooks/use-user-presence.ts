"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import type { UserActivitySummary, UserPresence, UsersPresenceResponse } from "@/types/admin";

import { adminFetch, qs } from "../lib/admin-fetch";

/** How often the open Users page asks the server for fresh activity. */
export const PRESENCE_POLL_MS = 30_000;

export interface PresenceState {
  users: Record<string, UserPresence>;
  summary: UserActivitySummary | null;
  /** Server clock minus browser clock, so "active now" holds even if this computer's clock is off. */
  clockOffsetMs: number;
}

/**
 * Polls `/api/admin/users/presence` for the given uids every 30 s while the tab is visible (and
 * at once when it becomes visible again). Keeps the last good values if a poll fails.
 */
export function useUserPresence(uids: readonly string[]): PresenceState {
  const key = useMemo(() => [...new Set(uids)].slice(0, 100).join(","), [uids]);
  const [state, setState] = useState<PresenceState>({ users: {}, summary: null, clockOffsetMs: 0 });

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controller: AbortController | null = null;

    function schedule() {
      clearTimeout(timer);
      if (!cancelled) timer = setTimeout(() => void poll(), PRESENCE_POLL_MS);
    }

    async function poll() {
      if (document.visibilityState !== "visible") {
        schedule();
        return;
      }
      controller?.abort();
      controller = new AbortController();
      const started = Date.now();
      try {
        const res = await adminFetch<UsersPresenceResponse>(`/api/admin/users/presence${qs({ uids: key })}`, {
          signal: controller.signal,
        });
        if (cancelled) return;
        const offset = Date.parse(res.now) - (started + (Date.now() - started) / 2);
        setState((prev) => ({
          users: { ...prev.users, ...res.users },
          summary: res.summary,
          clockOffsetMs: Number.isFinite(offset) ? offset : 0,
        }));
      } catch {
        // Keep the last values; the next poll tries again.
      }
      schedule();
    }

    function onVisibility() {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        void poll();
      }
    }

    void poll();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [key]);

  return state;
}

/* ── A clock that re-renders "5 min ago" labels ───────────────────────────── */

const TICK_MS = 10_000;

function subscribeClock(onTick: () => void) {
  const id = setInterval(onTick, TICK_MS / 2);
  return () => clearInterval(id);
}
// Rounded to the tick, so React sees the same value until the next tick.
const readClock = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;
const readServerClock = () => 0;

/** Current time, updated every 10 s (0 while server-rendering). */
export function useNow(): number {
  return useSyncExternalStore(subscribeClock, readClock, readServerClock);
}
