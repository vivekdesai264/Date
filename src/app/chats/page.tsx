import React, { Suspense } from "react";
import type { Metadata } from "next";
import { ChatsViewV2 } from "@/components/v2/ChatsViewV2";

export const metadata: Metadata = {
  title: "Chats",
  description: "Conversations, Chat Tools, Date Planner, and Vanish Mode.",
};

export default function ChatsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--white)] text-sm font-semibold text-[var(--muted)]">
          Loading chats...
        </div>
      }
    >
      <ChatsViewV2 />
    </Suspense>
  );
}
