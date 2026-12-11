import "server-only";

import { Timestamp, type Query } from "firebase-admin/firestore";

import type { AnalyticsGranularity, AnalyticsRangeKey, AnalyticsReport, TimeSeriesPoint } from "@/types/admin";

import { cached } from "../cache";
import { DAY_MS, col, countQuery, startOfTodayIst } from "../firestore";
import { ApiError } from "../http";

/**
 * Growth over a date range, bucketed by IST day, week or month. Each bucket is one Firestore
 * count() aggregation per series. Results are cached for 5 minutes per range.
 */

const MAX_RANGE_DAYS = 400;

function istParts(date: Date): { y: number; m: number; d: number } {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(date)
    .split("-")
    .map(Number);
  return { y: y ?? 1970, m: m ?? 1, d: d ?? 1 };
}

function istDate(y: number, m: number, d: number): Date {
  const pad = (n: number) => String(n).padStart(2, "0");
  // Normalise overflowing months/days through UTC, then pin to IST midnight.
  const normal = new Date(Date.UTC(y, m - 1, d));
  return new Date(
    `${normal.getUTCFullYear()}-${pad(normal.getUTCMonth() + 1)}-${pad(normal.getUTCDate())}T00:00:00+05:30`,
  );
}

function resolveRange(
  range: AnalyticsRangeKey,
  fromIso?: string,
  toIso?: string,
): { from: Date; to: Date; granularity: AnalyticsGranularity } {
  const now = new Date();
  const tomorrow = new Date(startOfTodayIst(now).getTime() + DAY_MS);
  if (range === "custom") {
    if (!fromIso || !toIso) throw new ApiError("VALIDATION_ERROR", "Choose both dates for a custom range.");
    const fromParts = istParts(new Date(fromIso));
    const toParts = istParts(new Date(toIso));
    const from = istDate(fromParts.y, fromParts.m, fromParts.d);
    const to = istDate(toParts.y, toParts.m, toParts.d + 1);
    const days = (to.getTime() - from.getTime()) / DAY_MS;
    if (days <= 0) throw new ApiError("VALIDATION_ERROR", "The start date must be before the end date.");
    if (days > MAX_RANGE_DAYS) throw new ApiError("VALIDATION_ERROR", `Choose at most ${MAX_RANGE_DAYS} days.`);
    return { from, to, granularity: days <= 62 ? "day" : days <= 200 ? "week" : "month" };
  }
  if (range === "year") {
    const { y } = istParts(now);
    return { from: istDate(y, 1, 1), to: tomorrow, granularity: "month" };
  }
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  return {
    from: new Date(tomorrow.getTime() - days * DAY_MS),
    to: tomorrow,
    granularity: days <= 31 ? "day" : "week",
  };
}

function buckets(from: Date, to: Date, granularity: AnalyticsGranularity): Array<{ start: Date; end: Date }> {
  const out: Array<{ start: Date; end: Date }> = [];
  let start = from;
  while (start < to) {
    let end: Date;
    if (granularity === "month") {
      const { y, m } = istParts(start);
      end = istDate(y, m + 1, 1);
    } else {
      end = new Date(start.getTime() + (granularity === "week" ? 7 : 1) * DAY_MS);
    }
    if (end > to) end = to;
    out.push({ start, end });
    start = end;
  }
  return out;
}

/** Runs async jobs with a concurrency cap (count queries are cheap but not free). */
async function mapLimit<T, R>(items: T[], limit: number, run: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await run(items[index] as T);
      }
    }),
  );
  return results;
}

async function series(base: Query, field: string, ranges: Array<{ start: Date; end: Date }>): Promise<TimeSeriesPoint[]> {
  return mapLimit(ranges, 12, async ({ start, end }) => ({
    date: start.toISOString(),
    value: await countQuery(
      base.where(field, ">=", Timestamp.fromDate(start)).where(field, "<", Timestamp.fromDate(end)),
    ),
  }));
}

const sum = (points: TimeSeriesPoint[]) => points.reduce((total, p) => total + p.value, 0);

export async function getAnalytics(params: {
  range: AnalyticsRangeKey;
  from?: string;
  to?: string;
}): Promise<AnalyticsReport> {
  const { from, to, granularity } = resolveRange(params.range, params.from, params.to);
  const key = `stats:analytics:${from.toISOString()}:${to.toISOString()}:${granularity}`;
  return cached(key, 5 * 60_000, async () => {
    const ranges = buckets(from, to, granularity);
    const [signups, listings, sold] = await Promise.all([
      series(col("users"), "createdAt", ranges),
      series(col("listings"), "createdAt", ranges),
      series(col("listings"), "soldAt", ranges),
    ]);
    const totals = { signups: sum(signups), listings: sum(listings), sold: sum(sold) };
    return {
      generatedAt: new Date().toISOString(),
      from: from.toISOString(),
      to: to.toISOString(),
      granularity,
      totals,
      series: { signups, listings, sold },
      sellThrough: totals.listings > 0 ? totals.sold / totals.listings : null,
    };
  });
}
