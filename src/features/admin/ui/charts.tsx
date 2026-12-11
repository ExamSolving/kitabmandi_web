"use client";

import { Table2, TrendingUp } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { cn } from "@/lib/cn";
import type { AnalyticsGranularity, TimeSeriesPoint } from "@/types/admin";

import { formatNumber } from "../lib/format";

/**
 * Recharts wrappers in KitabMandi colours: series 1 green, series 2 saffron, series 3 ink blue
 * (`--viz-series-*` in globals.css, tuned for both themes). One y-axis, a legend from two series,
 * a hover tooltip, and a table view for every chart.
 */

export interface ChartSeries {
  key: string;
  label: string;
  points: TimeSeriesPoint[];
}

const SERIES_COLORS = ["var(--viz-series-1)", "var(--viz-series-2)", "var(--viz-series-3)"] as const;
const color = (index: number) => SERIES_COLORS[index % SERIES_COLORS.length];

/** Buckets start at IST midnight, so labels are formatted in IST too. */
function bucketLabel(iso: string, granularity: AnalyticsGranularity): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (granularity === "month") {
    return d.toLocaleDateString("en-IN", { month: "short", year: "2-digit", timeZone: "Asia/Kolkata" });
  }
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

function mergeSeries(series: ChartSeries[]): Array<Record<string, number | string>> {
  const byDate = new Map<string, Record<string, number | string>>();
  for (const s of series) {
    for (const point of s.points) {
      const row = byDate.get(point.date) ?? { date: point.date };
      row[s.key] = point.value;
      byDate.set(point.date, row);
    }
  }
  return [...byDate.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

interface TooltipItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
}

function ChartTooltip({
  active,
  payload,
  label,
  granularity,
  labels,
}: {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string | number;
  granularity: AnalyticsGranularity;
  labels: Record<string, string>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-elevated">
      <p className="font-semibold text-foreground">{bucketLabel(String(label ?? ""), granularity)}</p>
      <ul className="mt-1 space-y-0.5">
        {payload.map((item) => (
          <li key={String(item.dataKey)} className="flex items-center gap-2 text-muted">
            <span aria-hidden="true" className="size-2 rounded-full" style={{ background: item.color }} />
            <span>{labels[String(item.dataKey)] ?? item.name}</span>
            <span className="ml-auto pl-3 font-semibold text-foreground tabular-nums">
              {formatNumber(typeof item.value === "number" ? item.value : Number(item.value))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TimeSeriesChart({
  series,
  granularity,
  kind = "area",
  height = 240,
}: {
  series: ChartSeries[];
  granularity: AnalyticsGranularity;
  kind?: "area" | "bar";
  height?: number;
}) {
  const data = useMemo(() => mergeSeries(series), [series]);
  const labels = useMemo(() => Object.fromEntries(series.map((s) => [s.key, s.label])), [series]);
  const gradientId = useId().replace(/:/g, "");
  const axis = { tickLine: false, axisLine: false, tick: { fill: "var(--fg-subtle)", fontSize: 11 } } as const;
  const common = { data, margin: { top: 8, right: 8, left: -14, bottom: 0 } } as const;
  const legend =
    series.length >= 2 ? (
      <Legend
        verticalAlign="top"
        height={28}
        iconType="circle"
        iconSize={8}
        formatter={(value: string) => <span className="text-xs text-muted">{labels[value] ?? value}</span>}
      />
    ) : null;
  const tooltip = (
    <Tooltip
      cursor={{ stroke: "var(--border-strong)", fill: "var(--surface-muted)", opacity: 0.6 }}
      content={<ChartTooltip granularity={granularity} labels={labels} />}
    />
  );
  const xAxis = (
    <XAxis dataKey="date" tickFormatter={(value: string) => bucketLabel(value, granularity)} minTickGap={24} {...axis} />
  );
  const yAxis = <YAxis allowDecimals={false} width={44} {...axis} />;
  const grid = <CartesianGrid vertical={false} stroke="var(--viz-grid)" strokeDasharray="2 4" />;

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        {kind === "bar" ? (
          <BarChart {...common} barCategoryGap="25%">
            {grid}
            {xAxis}
            {yAxis}
            {tooltip}
            {legend}
            {series.map((s, index) => (
              <Bar key={s.key} dataKey={s.key} name={s.key} fill={color(index)} radius={[5, 5, 0, 0]} maxBarSize={26} />
            ))}
          </BarChart>
        ) : (
          <AreaChart {...common}>
            <defs>
              {series.map((s, index) => (
                <linearGradient key={s.key} id={`${gradientId}-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color(index)} stopOpacity={0.26} />
                  <stop offset="100%" stopColor={color(index)} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            {grid}
            {xAxis}
            {yAxis}
            {tooltip}
            {legend}
            {series.map((s, index) => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.key}
                stroke={color(index)}
                strokeWidth={2.25}
                fill={`url(#${gradientId}-${index})`}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)" }}
              />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

/** A titled chart card with a chart ⇄ table toggle. */
export function ChartCard({
  title,
  description,
  series,
  granularity,
  kind = "area",
  total,
  footer,
  className,
  height,
}: {
  title: string;
  description?: ReactNode;
  series: ChartSeries[];
  granularity: AnalyticsGranularity;
  kind?: "area" | "bar";
  total?: ReactNode;
  footer?: ReactNode;
  className?: string;
  height?: number;
}) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const rows = useMemo(() => mergeSeries(series), [series]);
  const empty = series.every((s) => s.points.every((p) => p.value === 0));

  return (
    <section className={cn("rounded-2xl border border-border bg-surface p-5 shadow-card", className)}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold tracking-[-0.01em] text-foreground">{title}</h3>
          {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {total !== undefined ? (
            <span className="font-display text-xl font-semibold text-foreground tabular-nums">{total}</span>
          ) : null}
          <button
            type="button"
            onClick={() => setView((v) => (v === "chart" ? "table" : "chart"))}
            aria-label={view === "chart" ? "Show as table" : "Show as chart"}
            title={view === "chart" ? "Show as table" : "Show as chart"}
            className="rounded-full p-1.5 text-subtle hover:bg-surface-muted hover:text-foreground"
          >
            {view === "chart" ? <Table2 aria-hidden="true" className="size-4" /> : <TrendingUp aria-hidden="true" className="size-4" />}
          </button>
        </div>
      </header>
      {view === "chart" ? (
        empty ? (
          <div className="flex h-[240px] items-center justify-center rounded-xl bg-surface-muted/60 text-xs text-subtle">
            No activity in this range yet.
          </div>
        ) : (
          <TimeSeriesChart series={series} granularity={granularity} kind={kind} height={height} />
        )
      ) : (
        <div className="max-h-[240px] overflow-auto rounded-xl border border-border">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-surface-muted">
              <tr>
                <th scope="col" className="px-3 py-1.5 text-left font-semibold text-subtle">
                  Period
                </th>
                {series.map((s) => (
                  <th key={s.key} scope="col" className="px-3 py-1.5 text-right font-semibold text-subtle">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={String(row.date)} className="border-t border-border">
                  <td className="px-3 py-1.5 text-foreground">{bucketLabel(String(row.date), granularity)}</td>
                  {series.map((s) => (
                    <td key={s.key} className="px-3 py-1.5 text-right text-foreground tabular-nums">
                      {formatNumber(Number(row[s.key] ?? 0))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {footer ? <div className="mt-3 text-xs text-muted">{footer}</div> : null}
    </section>
  );
}

/** Horizontal bars for a handful of categories (sorted by the caller). */
export function CategoryBars({ items }: { items: Array<{ label: string; value: number }> }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5">
      {items.map((item, index) => (
        <li key={item.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate font-medium text-foreground">{item.label}</span>
            <span className="font-semibold text-foreground tabular-nums">{formatNumber(item.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full"
              style={{
                width: `${(item.value / max) * 100}%`,
                minWidth: item.value > 0 ? 6 : 0,
                background: index === 0 ? "var(--viz-series-2)" : "var(--viz-series-1)",
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
