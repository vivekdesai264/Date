import React, { Suspense } from "react";
import type { Metadata } from "next";
import { IcebreakersViewV2 } from "@/components/v2/IcebreakersViewV2";

export const metadata: Metadata = {
  title: "Icebreakers",
  description: "Play solo or invite a match to Would You Rather?, 2 Truths & a Lie, or Compatibility Trivia.",
};

export default function IcebreakersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--white)] text-sm font-semibold text-[var(--muted)]">
          Loading icebreakers...
        </div>
      }
    >
      <IcebreakersViewV2 />
    </Suspense>
  );
}
