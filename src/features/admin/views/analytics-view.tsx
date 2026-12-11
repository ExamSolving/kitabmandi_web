"use client";

import { BadgeCheck, BookOpen, Percent, UserPlus } from "lucide-react";
import { useState } from "react";

import type { AnalyticsReport } from "@/types/admin";

import { useAdminQuery } from "../hooks/use-admin-query";
import { qs } from "../lib/admin-fetch";
import { formatDate, formatNumber, formatPercent } from "../lib/format";
import { ChartCard } from "../ui/charts";
import { DateRangePicker, dateRangeParams, type DateRangeValue } from "../ui/filters";
import { ErrorState, PageHeader, Skeleton } from "../ui/primitives";
import { StatCard, StatGrid } from "../ui/stat-card";

export function AnalyticsView() {
  const [range, setRange] = useState<DateRangeValue>({ range: "30d", from: "", to: "" });
  const { data, error, isLoading, isRefreshing, refetch } = useAdminQuery<AnalyticsReport>(`/api/admin/analytics${qs(dateRangeParams(range))}`);
  const loading = (isLoading || isRefreshing) && !data;
  const unit = data?.granularity === "month" ? "month" : data?.granularity === "week" ? "week" : "day";

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Analytics"
        description={
          data
            ? `${formatDate(data.from)} – ${formatDate(new Date(new Date(data.to).getTime() - 1).toISOString())} · per ${unit} (IST). Counted from Firestore, cached for 5 minutes.`
            : "Growth of KitabMandi over time, counted from Firestore."
        }
        actions={<DateRangePicker value={range} onChange={setRange} />}
      />
      {error && !data ? <ErrorState message={error.message} onRetry={refetch} /> : null}
      {!error || data ? (
        <div className="space-y-6">
          <StatGrid>
            <StatCard label="New students" value={data?.totals.signups} icon={UserPlus} tone="primary" isLoading={loading} />
            <StatCard label="New listings" value={data?.totals.listings} icon={BookOpen} tone="accent" isLoading={loading} />
            <StatCard label="Marked sold" value={data?.totals.sold} icon={BadgeCheck} tone="success" isLoading={loading} />
            <StatCard
              label="Sold vs posted"
              value={data ? formatPercent(data.sellThrough) : undefined}
              hint="Listings marked sold ÷ listings posted in the range"
              icon={Percent}
              tone="info"
              isLoading={loading}
            />
          </StatGrid>
          {data ? (
            <div className="grid gap-6 xl:grid-cols-2">
              <ChartCard
                className="xl:col-span-2"
                title="Sign-ups and new listings"
                granularity={data.granularity}
                series={[
                  { key: "signups", label: "Sign-ups", points: data.series.signups },
                  { key: "listings", label: "New listings", points: data.series.listings },
                ]}
              />
              <ChartCard
                title="Listings marked sold"
                granularity={data.granularity}
                kind="bar"
                total={formatNumber(data.totals.sold)}
                series={[{ key: "sold", label: "Sold", points: data.series.sold }]}
                footer="Sold listings are deleted by the app 7 days later, so older months can count fewer than really sold."
              />
              <ChartCard
                title="New students"
                granularity={data.granularity}
                kind="bar"
                total={formatNumber(data.totals.signups)}
                series={[{ key: "signups", label: "Sign-ups", points: data.series.signups }]}
              />
            </div>
          ) : (
            <div className="grid gap-6 xl:grid-cols-2">
              <Skeleton className="h-[318px] xl:col-span-2" />
              <Skeleton className="h-[318px]" />
              <Skeleton className="h-[318px]" />
            </div>
          )}
        </div>
      ) : null}
    </>
  );
}
