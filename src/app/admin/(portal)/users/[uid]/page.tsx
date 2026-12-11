"use client";

import { useParams } from "next/navigation";

import { UserDetailView } from "@/features/admin/views/user-detail-view";

export default function Page() {
  const params = useParams<{ uid: string }>();
  return <UserDetailView uid={params.uid} />;
}
