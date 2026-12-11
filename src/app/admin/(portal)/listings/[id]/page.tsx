"use client";

import { useParams } from "next/navigation";

import { ListingDetailView } from "@/features/admin/views/listing-detail-view";

export default function Page() {
  const params = useParams<{ id: string }>();
  return <ListingDetailView id={params.id} />;
}
