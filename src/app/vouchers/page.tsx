import React, { Suspense } from "react";
import type { Metadata } from "next";
import { VouchersViewV2 } from "@/components/vouchers/VouchersViewV2";

export const metadata: Metadata = {
  title: "Partner Vouchers",
  description: "10% Demo date-plan partner vouchers on Date².",
};

export default function VouchersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center text-sm font-semibold text-[var(--muted)]">
          Loading vouchers...
        </div>
      }
    >
      <VouchersViewV2 />
    </Suspense>
  );
}
