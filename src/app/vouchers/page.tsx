import React, { Suspense } from "react";
import type { Metadata } from "next";
import { VouchersViewV2 } from "@/components/vouchers/VouchersViewV2";

export const metadata: Metadata = {
  title: "Digital Partner Vouchers",
  description: "View your 10% demo partner vouchers for confirmed dates.",
};

export default function VouchersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--white)] text-sm font-semibold text-[var(--muted)]">
          Loading vouchers...
        </div>
      }
    >
      <VouchersViewV2 />
    </Suspense>
  );
}
