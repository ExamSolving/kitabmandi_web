"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Button } from "./button";
import { EmptyState, ErrorState, InlineSpinner, Skeleton } from "./primitives";

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  /** Hidden below the md breakpoint to keep phones readable. */
  hideOnMobile?: boolean;
  align?: "left" | "right" | "center";
}

interface DataTableProps<T> {
  columns: Array<Column<T>>;
  rows: T[];
  rowKey: (row: T) => string;
  isLoading?: boolean;
  error?: { message: string } | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: ReactNode;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  onRowClick?: (row: T) => void;
  footer?: ReactNode;
  skeletonRows?: number;
  className?: string;
}

/** Responsive table with skeletons, empty and error states and a "Load more" footer. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  isLoading = false,
  error = null,
  onRetry,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  onRowClick,
  footer,
  skeletonRows = 6,
  className,
}: DataTableProps<T>) {
  if (error && rows.length === 0) return <ErrorState message={error.message} onRetry={onRetry} className={className} />;
  if (!isLoading && rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} className={className} />;
  }

  const align = (value?: Column<T>["align"]) =>
    value === "right" ? "text-right" : value === "center" ? "text-center" : "text-left";

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-surface shadow-card", className)}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-muted/70">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "px-4 py-3 text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap text-subtle uppercase",
                    align(column.align),
                    column.hideOnMobile && "hidden md:table-cell",
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && rows.length === 0
              ? Array.from({ length: skeletonRows }, (_, i) => (
                  <tr key={`skeleton-${i}`} className="border-b border-border last:border-b-0">
                    {columns.map((column) => (
                      <td key={column.key} className={cn("px-4 py-3.5", column.hideOnMobile && "hidden md:table-cell")}>
                        <Skeleton className="h-4 w-[70%]" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr
                    key={rowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      "border-b border-border transition-colors last:border-b-0",
                      onRowClick && "cursor-pointer hover:bg-primary-soft/40",
                    )}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          "px-4 py-3 align-middle",
                          align(column.align),
                          column.hideOnMobile && "hidden md:table-cell",
                          column.className,
                        )}
                      >
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {error ? (
        <p role="alert" className="border-t border-border bg-error-soft px-4 py-2 text-xs text-error">
          {error.message}
        </p>
      ) : null}
      {hasMore || footer || isLoadingMore ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <div className="text-xs text-muted">{footer}</div>
          {hasMore || isLoadingMore ? (
            <Button variant="secondary" size="sm" onClick={onLoadMore} disabled={isLoadingMore || !onLoadMore}>
              {isLoadingMore ? <InlineSpinner /> : null}
              Load more
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
