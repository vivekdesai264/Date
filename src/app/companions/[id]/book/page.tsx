import React, { Suspense } from "react";
import type { Metadata } from "next";
import { CompanionBookingFlowView } from "@/components/companions/CompanionBookingFlowView";

export const metadata: Metadata = {
  title: "Book Companion Safety Escrow",
  description: "Demo booking, public-venue check-in OTP, and SOS HUD on Date².",
};

export default async function CompanionBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center text-sm font-semibold text-[var(--muted)]">
          Loading booking flow...
        </div>
      }
    >
      <CompanionBookingFlowView companionId={id} />
    </Suspense>
  );
}
