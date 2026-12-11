import type { Metadata } from "next";

import { ChatsView } from "@/features/admin/views/chats-view";

export const metadata: Metadata = { title: "Chats" };

export default function Page() {
  return <ChatsView />;
}
