"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import {
  cancelAutoPayMandate,
  getBillingHistory,
  toggleGracePeriodDemo,
  type BillingHistoryEntry,
} from "@/services/billing";

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function BillingLedgerViewV2() {
  const { subscription, activeTier, clearSelection } = useBillingSync();
  const [history, setHistory] = useState<BillingHistoryEntry[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const loadHistory = useCallback(() => {
    void getBillingHistory().then(setHistory);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, subscription?.updatedAt]);

  const inGrace = Boolean(subscription?.gracePeriodEndsAt);
  const hasMandate = Boolean(subscription?.autoPayMandateActive);

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="plans"
        topBarTitle="Billing ledger"
        eyebrow="SUBSCRIPTION & LEDGER · DEMO"
        title="Billing & Payments Ledger"
        subtitle="Manage your Demo plan mandate, 48-hour renewal grace preview, and local receipt log."
        backHref="/plans"
      >
        <div className="space-y-5">
          {notice && (
            <div
              role="status"
              className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
            >
              {notice}
            </div>
          )}

          {/* 48-Hour Grace Period Banner */}
          {inGrace && (
            <div className="rounded-[18px] border border-[var(--d2-warning)] bg-[var(--d2-warning-soft)] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--d2-warning)]" />
                  <div>
                    <p className="text-sm font-bold text-[var(--d2-ink)]">
                      48-Hour Renewal Grace Period Active (Demo)
                    </p>
                    <p className="mt-1 text-xs text-[var(--d2-muted)]">
                      Simulated AutoPay retry pending until{" "}
                      {formatDate(subscription?.gracePeriodEndsAt)}. Update your Demo renewal state before grace expires.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    toggleGracePeriodDemo(false);
                    setNotice("Demo renewal resolved cleanly.");
                  }}
                  className="v2-btn-primary text-xs"
                >
                  Resolve Renewal (Demo)
                </button>
              </div>
            </div>
          )}

          {/* Active Membership & AutoPay Mandate Card */}
          <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                  DEMO MEMBERSHIP &amp; MANDATE
                </p>
                <h2 className="mt-1 text-xl font-bold text-[var(--d2-ink)]">
                  {activeTier
                    ? `Date² ${activeTier.name} (${activeTier.priceLabel}/mo)`
                    : "Date² Free Tier"}
                </h2>
                <p className="mt-1 text-xs text-[var(--d2-muted)]">
                  {hasMandate
                    ? `Simulated UPI AutoPay Mandate: ${subscription?.mandateId ?? "MND-DEMO"} · Next placeholder renewal: ${formatDate(subscription?.nextBillingDate)}`
                    : "No active UPI AutoPay mandate (payments are disabled in Demo mode)."}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-pale-lime)] px-3 py-1 text-xs font-bold text-[var(--d2-pale-lime-ink)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                Demo Only
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              {hasMandate && (
                <button
                  type="button"
                  onClick={() => {
                    cancelAutoPayMandate();
                    setNotice("UPI AutoPay mandate paused in Demo mode.");
                  }}
                  className="v2-btn-secondary text-xs"
                >
                  Pause AutoPay Mandate (Demo)
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  toggleGracePeriodDemo(!inGrace);
                  setNotice(
                    inGrace
                      ? "Cleared 48h grace period preview."
                      : "Activated 48h renewal grace period preview (Demo)."
                  );
                }}
                className="v2-btn-secondary text-xs"
              >
                {inGrace
                  ? "Clear 48h Grace Preview"
                  : "Simulate 48h Grace Period (Demo)"}
              </button>

              {activeTier && (
                <button
                  type="button"
                  onClick={() => {
                    clearSelection();
                    setNotice("Subscription selection cleared.");
                  }}
                  className="v2-btn-secondary text-xs"
                >
                  Cancel Membership (Demo)
                </button>
              )}
            </div>
          </section>

          {/* Transaction Ledger */}
          <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[var(--d2-blue)]" />
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  Ledger Entries (Local Demo)
                </h2>
              </div>
              <span className="text-xs font-medium text-[var(--d2-muted)]">
                {history.length} total
              </span>
            </div>

            {history.length === 0 ? (
              <div className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-6 text-center">
                <CreditCard className="mx-auto h-7 w-7 text-[var(--d2-muted)]" />
                <p className="mt-2 text-sm font-bold text-[var(--d2-ink)]">
                  No Demo transactions logged
                </p>
                <p className="mt-1 text-xs text-[var(--d2-muted)]">
                  Select a tier or Date Plan pass on Subscription &amp; Billing to preview receipt entries.
                </p>
                <Link href="/plans" className="v2-btn-primary mt-4 text-xs">
                  View Plans
                </Link>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--d2-ink)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[var(--d2-muted)]">
                        {item.method} · {formatDate(item.createdAt)} ·{" "}
                        <span className="font-mono">{item.referenceId}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold tabular-nums text-[var(--d2-ink)]">
                        {item.amountInr > 0 ? `₹${item.amountInr}` : "—"}
                      </span>
                      <Link
                        href={`/plans/confirmation?ref=${encodeURIComponent(item.referenceId)}`}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-2.5 font-semibold text-[var(--d2-blue)] hover:opacity-90"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Receipt</span>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
