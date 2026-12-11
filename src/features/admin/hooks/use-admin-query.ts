"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminFetch } from "../lib/admin-fetch";

export interface QueryState<T> {
  data: T | null;
  error: AdminApiError | null;
  isLoading: boolean;
  isRefreshing: boolean;
  refetch: () => void;
}

interface Resolved<T> {
  path: string | null;
  tick: number;
  data: T | null;
  error: AdminApiError | null;
}

function toApiError(err: unknown): AdminApiError {
  return err instanceof AdminApiError
    ? err
    : new AdminApiError("INTERNAL", "Unexpected error.", 500);
}

/**
 * Minimal data hook for admin pages: fetches `path` whenever it changes,
 * aborts stale requests, exposes loading / error / retry. `null` path = idle.
 * Loading flags are *derived* from which request last resolved, so no state
 * is written synchronously inside effects.
 */
export function useAdminQuery<T>(path: string | null): QueryState<T> {
  const [tick, setTick] = useState(0);
  const [resolved, setResolved] = useState<Resolved<T>>({
    path: null,
    tick: -1,
    data: null,
    error: null,
  });

  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    adminFetch<T>(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResolved({ path, tick, data, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setResolved((prev) => ({
          path,
          tick,
          // Keep the last good payload for this path so the page can show a retry banner over it.
          data: prev.path === path ? prev.data : null,
          error: toApiError(err),
        }));
      });
    return () => controller.abort();
  }, [path, tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  const samePath = path !== null && resolved.path === path;
  const current = samePath && resolved.tick === tick;
  return {
    data: samePath ? resolved.data : null,
    error: current ? resolved.error : null,
    isLoading: path !== null && !samePath,
    isRefreshing: samePath && !current,
    refetch,
  };
}

export interface MutationState<TInput, TOutput> {
  mutate: (input: TInput) => Promise<TOutput>;
  isPending: boolean;
  error: AdminApiError | null;
  reset: () => void;
}

/** Wraps a mutating request with pending/error state. */
export function useAdminMutation<TInput, TOutput>(
  run: (input: TInput) => Promise<TOutput>,
): MutationState<TInput, TOutput> {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<AdminApiError | null>(null);

  const mutate = useCallback(
    async (input: TInput) => {
      setIsPending(true);
      setError(null);
      try {
        return await run(input);
      } catch (err) {
        const apiError = toApiError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setIsPending(false);
      }
    },
    [run],
  );

  const reset = useCallback(() => setError(null), []);
  return { mutate, isPending, error, reset };
}
