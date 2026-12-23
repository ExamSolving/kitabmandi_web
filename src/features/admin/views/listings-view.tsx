"use client";

import { Eye, MapPin, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";

import type { AdminListing } from "@/types/admin";
import { LISTING_CATEGORIES } from "@/types/admin";

import { usePagedQuery } from "../hooks/use-paged-query";
import { qs } from "../lib/admin-fetch";
import { formatInr, formatNumber, formatRelative } from "../lib/format";
import { adminLinks } from "../lib/links";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { FilterBar, FilterSelect, SearchInput } from "../ui/filters";
import { EmptyState, ErrorState, InlineSpinner, PageHeader, Skeleton, Switch, Tabs } from "../ui/primitives";
import { StatusBadge, listingStatusMeta } from "../ui/status";

type StatusFilter = "all" | "active" | "sold" | "removed" | "deleted";

export function ListingsView() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("active");
  const [category, setCategory] = useState("");
  const [featured, setFeatured] = useState(false);
  const [sets, setSets] = useState(false);

  const buildPath = useCallback(
    (cursor: string | null) =>
      `/api/admin/listings${qs({
        q,
        status,
        category,
        featured: featured ? "true" : undefined,
        sets: sets ? "true" : undefined,
        cursor,
        pageSize: 24,
      })}`,
    [q, status, category, featured, sets],
  );
  const page = usePagedQuery<AdminListing>(buildPath);

  return (
    <>
      <PageHeader
        eyebrow="Marketplace"
        title="Listings"
        description="Every book and item posted in the app. Feature the good ones, remove what breaks the rules."
      />
      <FilterBar>
        <SearchInput value={q} onChange={setQ} placeholder="Title, listing id or seller uid" />
        <FilterSelect
          label="Category"
          value={category}
          onChange={setCategory}
          options={[{ value: "", label: "All categories" }, ...LISTING_CATEGORIES.map((c) => ({ value: c, label: c }))]}
        />
        <label className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-[13px] font-medium text-muted shadow-card">
          <Switch checked={featured} onChange={setFeatured} label="Featured only" />
          Featured only
        </label>
        <label className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-[13px] font-medium text-muted shadow-card">
          <Switch checked={sets} onChange={setSets} label="Complete sets only" />
          Complete sets only
        </label>
      </FilterBar>
      <Tabs
        className="mb-5 w-fit"
        value={status}
        onChange={setStatus}
        label="Status"
        items={[
          { value: "active", label: "Live" },
          { value: "sold", label: "Sold" },
          { value: "removed", label: "Removed" },
          { value: "deleted", label: "Deleted by seller" },
          { value: "all", label: "All" },
        ]}
      />

      {page.error && page.items.length === 0 ? <ErrorState message={page.error.message} onRetry={page.refresh} /> : null}

      {!page.isLoading && !page.error && page.items.length === 0 ? (
        <EmptyState
          title={q ? "No matching listings" : "No listings here"}
          description={q ? "Search matches the start of a title (as typed or capitalised), an exact listing id or a seller's uid." : undefined}
        />
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {page.items.map((listing) => (
          <li key={listing.id}>
            <ListingCard listing={listing} />
          </li>
        ))}
        {page.isLoading
          ? Array.from({ length: 8 }, (_, i) => (
              <li key={`s-${i}`}>
                <Skeleton className="h-[330px] rounded-2xl" />
              </li>
            ))
          : null}
      </ul>

      {page.error && page.items.length > 0 ? <p className="mt-4 text-xs text-error">{page.error.message}</p> : null}
      {page.hasMore || page.isLoadingMore ? (
        <div className="mt-6 flex justify-center">
          <Button variant="secondary" onClick={page.loadMore} disabled={page.isLoadingMore}>
            {page.isLoadingMore ? <InlineSpinner /> : null}
            Load more listings
          </Button>
        </div>
      ) : null}
      {q && page.items.length > 0 ? <p className="mt-4 text-center text-xs text-subtle">Showing up to 50 matches.</p> : null}
    </>
  );
}

function ListingCard({ listing }: { listing: AdminListing }) {
  const cover = listing.images[0];
  return (
    <Link
      href={adminLinks.listing(listing.id)}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-float"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-muted">
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="bg-dots flex h-full items-center justify-center text-xs text-subtle">No photo</div>
        )}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <StatusBadge meta={listingStatusMeta[listing.status]} />
          {listing.isFeatured ? (
            <Badge tone="accent">
              <Sparkles aria-hidden="true" className="size-3" /> Featured
            </Badge>
          ) : null}
          {listing.set ? (
            <Badge tone={listing.set.complete ? "success" : "info"}>
              {listing.set.complete ? `Complete set · ${listing.set.count}` : `Set · ${listing.set.count} books`}
            </Badge>
          ) : null}
        </div>
        <span className="absolute right-3 bottom-3 rounded-full bg-[#0b1a12]/75 px-3 py-1 font-display text-sm font-semibold text-white backdrop-blur">
          {formatInr(listing.price)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="line-clamp-2 font-medium text-foreground">{listing.title}</p>
        <p className="truncate text-xs text-subtle">
          {[listing.category.main, listing.category.sub].filter(Boolean).join(" · ") || "No category"} · {listing.condition || "—"}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-subtle">
          <span className="flex min-w-0 items-center gap-1 truncate">
            <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
            {listing.location.city || "No city"}
          </span>
          <span className="flex shrink-0 items-center gap-3">
            <span className="flex items-center gap-1">
              <Eye aria-hidden="true" className="size-3.5" />
              {formatNumber(listing.views)}
            </span>
            {formatRelative(listing.createdAt)}
          </span>
        </div>
        <p className="truncate text-xs text-muted">by {listing.seller.name}</p>
      </div>
    </Link>
  );
}
