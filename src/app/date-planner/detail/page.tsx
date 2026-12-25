import React, { Suspense } from "react";
import type { Metadata } from "next";
import { DatePlanDetailViewV2 } from "@/components/v2/DatePlanDetailViewV2";

export const metadata: Metadata = {
  title: "Itinerary Details – Date Planner",
  description: "Review every stop and cost estimate for your date itinerary.",
};

export default function DatePlanDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--white)] text-sm font-semibold text-[var(--muted)]">
          Loading itinerary details...
        </div>
      }
    >
      <DatePlanDetailViewV2 />
    </Suspense>
  );
}
