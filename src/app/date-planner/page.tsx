import React, { Suspense } from "react";
import type { Metadata } from "next";
import { DatePlannerViewV2 } from "@/components/v2/DatePlannerViewV2";

export const metadata: Metadata = {
  title: "Date Planner",
  description: "Plan a shared date with neighborhood, budget, and vibe.",
};

export default function DatePlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--white)] text-sm font-semibold text-[var(--muted)]">
          Loading date planner...
        </div>
      }
    >
      <DatePlannerViewV2 />
    </Suspense>
  );
}
