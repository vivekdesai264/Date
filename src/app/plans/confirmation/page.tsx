import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentConfirmationViewV2 } from "@/components/v2/PaymentConfirmationViewV2";

export const metadata: Metadata = {
  title: "Demo Payment Confirmation",
  description: "Demo entitlement receipt and ledger navigation on Date².",
};

export default function PlansConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center text-sm font-semibold text-[var(--muted)]">
          Loading receipt...
        </div>
      }
    >
      <PaymentConfirmationViewV2 />
    </Suspense>
  );
}
