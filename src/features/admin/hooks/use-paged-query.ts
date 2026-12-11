"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminFetch } from "../lib/admin-fetch";
import type { Page } from "@/types/admin";

export interface PagedState<T> {
  items: T[];
  error: AdminApiError | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  refresh: () => void;
  /** Replace (or drop, with `null`) items matching the predicate after a mutation. */
  replaceItem: (predicate: (item: T) => boolean, next: T | null) => void;
}

interface Resolved<T> {
  /** First-page URL the items belong to (filters). */
  base: string | null;
  tick: number;
  items: T[];
  nextCursor: string | null;
  error: AdminApiError | null;
}

function toApiError(err: unknown): AdminApiError {
  return err instanceof AdminApiError
    ? err
    : new AdminApiError("INTERNAL", "Unexpected error.", 500);
}

/**
 * Cursor ("load more") pagination over a paginated admin endpoint.
 * `buildPath(cursor)` must be memoised by the caller (useCallback) and pure:
 * its first-page URL identifies the filter set, and changing it resets the list.
 */
export function usePagedQuery<T>(buildPath: (cursor: string | null) => string): PagedState<T> {
  const base = buildPath(null);
  const [tick, setTick] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [resolved, setResolved] = useState<Resolved<T>>({
    base: null,
    tick: -1,
    items: [],
    nextCursor: null,
    error: null,
  });

  // First page — re-runs whenever the filters (base URL) or the refresh tick change.
  useEffect(() => {
    const controller = new AbortController();
    adminFetch<Page<T>>(base, { signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setResolved({ base, tick, items: page.items, nextCursor: page.nextCursor, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setResolved((prev) => ({
          base,
          tick,
          items: prev.base === base ? prev.items : [],
          nextCursor: prev.base === base ? prev.nextCursor : null,
          error: toApiError(err),
        }));
      });
    return () => controller.abort();
  }, [base, tick]);

  const samePath = resolved.base === base;
  const current = samePath && resolved.tick === tick;
  const nextCursor = samePath ? resolved.nextCursor : null;

  const loadMore = useCallback(() => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    const path = buildPath(nextCursor);
    adminFetch<Page<T>>(path)
      .then((page) => {
        setResolved((prev) =>
          prev.base === base
            ? {
                ...prev,
                items: [...prev.items, ...page.items],
                nextCursor: page.nextCursor,
                error: null,
              }
            : prev,
        );
      })
      .catch((err: unknown) => {
        setResolved((prev) => (prev.base === base ? { ...prev, error: toApiError(err) } : prev));
      })
      .finally(() => setLoadingMore(false));
  }, [base, buildPath, nextCursor, loadingMore]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const replaceItem = useCallback((predicate: (item: T) => boolean, next: T | null) => {
    setResolved((prev) => ({
      ...prev,
      items:
        next === null
          ? prev.items.filter((item) => !predicate(item))
          : prev.items.map((item) => (predicate(item) ? next : item)),
    }));
  }, []);

  return {
    items: samePath ? resolved.items : [],
    error: current ? resolved.error : null,
    isLoading: !samePath,
    isLoadingMore: loadingMore,
    hasMore: nextCursor !== null,
    loadMore,
    refresh,
    replaceItem,
  };
}
