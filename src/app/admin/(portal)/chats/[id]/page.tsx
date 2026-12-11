"use client";

import { useParams } from "next/navigation";

import { ChatDetailView } from "@/features/admin/views/chat-detail-view";

export default function Page() {
  const params = useParams<{ id: string }>();
  return <ChatDetailView id={params.id} />;
}
