"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Receipt } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  getBillingHistory,
  type BillingHistoryEntry,
} from "@/services/billing";

export function PaymentConfirmationViewV2() {
  const searchParams = useSearchParams();
  const refParam = searchParams.get("ref");
  const [entry, setEntry] = useState<BillingHistoryEntry | null>(null);

  useEffect(() => {
    void getBillingHistory().then((list) => {
      if (refParam) {
        setEntry(list.find((i) => i.referenceId === refParam) ?? list[0] ?? null);
      } else {
        setEntry(list[0] ?? null);
      }
    });
  }, [refParam]);

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="plans"
        topBarTitle="Demo receipt"
        eyebrow="PAYMENT CONFIRMATION · DEMO"
        title="Demo Entitlement Activated"
        subtitle="Simulated Demo Gateway — no real UPI or card charge occurred."
        backHref="/plans"
      >
        <div className="mx-auto max-w-lg space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-sm">
            <div className="flex justify-between gap-2 border-b border-[var(--d2-hairline)] pb-2.5">
              <span className="text-[var(--d2-muted)]">Item / Plan</span>
              <span className="font-bold text-[var(--d2-ink)]">
                {entry?.title ?? "Demo Plan Selection"}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--d2-hairline)] pb-2.5">
              <span className="text-[var(--d2-muted)]">Demo Amount</span>
              <span className="font-bold tabular-nums text-[var(--d2-ink)]">
                {entry && entry.amountInr > 0 ? `₹${entry.amountInr} (Not Charged)` : "₹0 (Demo)"}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--d2-hairline)] pb-2.5">
              <span className="text-[var(--d2-muted)]">Method</span>
              <span className="font-medium text-[var(--d2-ink)]">
                {entry?.method ?? "UI Preview · Payment not connected"}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-b border-[var(--d2-hairline)] pb-2.5">
              <span className="text-[var(--d2-muted)]">Reference ID</span>
              <span className="font-mono text-xs font-bold text-[var(--d2-ink)]">
                {entry?.referenceId ?? refParam ?? "DEMO-RECEIPT"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--d2-muted)]">Status</span>
              <span className="rounded-full bg-[var(--d2-pale-lime)] px-2.5 py-0.5 text-xs font-bold text-[var(--d2-blue)]">
                Demo Active
              </span>
            </div>
          </section>

          <div className="space-y-2.5">
            <Link href="/plans/ledger" className="v2-btn-primary w-full">
              <Receipt className="h-4 w-4" />
              <span>View Billing Ledger &amp; Mandates</span>
            </Link>
            <Link href="/plans" className="v2-btn-secondary w-full">
              Return to Subscription &amp; Billing
            </Link>
          </div>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
