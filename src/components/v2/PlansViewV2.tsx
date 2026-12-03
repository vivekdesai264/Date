"use client";

import React, { useEffect, useState } from "react";
import { CreditCard, Receipt, Zap } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  PaidPlanSelectorCards,
  useBillingSync,
} from "@/components/v2/SubscriptionFlowSelector";
import {
  PAY_PER_PLAN_OPTIONS,
  getDatePlanPackConfig,
  getTierConfig,
  type DatePlanPackId,
  type SubscriptionTierId,
} from "@/config/plans";
import {
  getBillingHistory,
  type BillingHistoryEntry,
} from "@/services/billing";

function formatDisplayDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function PlansViewV2() {
  const {
    subscription,
    tierId,
    activeTier,
    datePlanCredits,
    selectTier,
    addDatePlanPass,
    clearSelection,
  } = useBillingSync();
  const [history, setHistory] = useState<BillingHistoryEntry[]>([]);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void getBillingHistory().then((entries) => {
      if (mounted) setHistory(entries);
    });
    return () => {
      mounted = false;
    };
  }, [subscription?.updatedAt]);

  const handleSelectTier = (nextTierId: SubscriptionTierId) => {
    selectTier(nextTierId);
    const chosen = getTierConfig(nextTierId);
    setBannerNotice(
      `${chosen.name} (${chosen.priceLabel}/mo) selected in UI preview state. Payment gateway execution is disabled.`
    );
  };

  const handleAddPack = (packId: DatePlanPackId) => {
    addDatePlanPass(packId);
    const pack = getDatePlanPackConfig(packId);
    setBannerNotice(
      `${pack.title} (₹${pack.priceInr}) preview pass added to your session.`
    );
  };

  const handleClearSelection = () => {
    clearSelection();
    setBannerNotice("Paid plan selection cleared.");
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="home"
        eyebrow="SUBSCRIPTION & BILLING"
        title="Plans & Passes"
        subtitle="Paid ₹50 & ₹100 monthly plans and ₹29–₹49 single Date Plan passes (UI-only preview)."
        backHref="/home"
      >
        <div className="mx-auto max-w-3xl space-y-5">
          {bannerNotice && (
            <div className="rounded-[16px] border border-[var(--line)] bg-[var(--lime-soft)] px-4 py-3 text-xs font-semibold text-[var(--ink)]">
              {bannerNotice}
            </div>
          )}

          {/* Current Subscription Card (UI-Only Display) */}
          <section className="rounded-[24px] border border-[var(--ink)] bg-[var(--ink)] p-5 text-[var(--white)] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--lime)]">
                  CURRENT SUBSCRIPTION
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold">
                    {activeTier ? activeTier.name : "No Paid Plan Selected"}
                  </h2>
                  {activeTier && (
                    <span className="rounded-full bg-[var(--blue)] px-2.5 py-0.5 text-xs font-bold text-[var(--white)]">
                      {activeTier.priceLabel}/mo
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[var(--line)]">
                  {activeTier
                    ? `Preview active · Next renewal placeholder: ${formatDisplayDate(
                        subscription?.nextBillingDate ?? null
                      )}`
                    : "Choose Plus (₹50/mo) or Premium (₹100/mo) below to preview paid perks across all flows."}
                </p>
                <p className="mt-1 text-xs text-[var(--lime)]">
                  Date Plan passes available: {datePlanCredits}
                </p>
              </div>

              {activeTier && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectTier(tierId === "plus" ? "premium" : "plus")
                    }
                    className="min-h-[44px] rounded-[12px] bg-[var(--lime)] px-4 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                  >
                    {tierId === "plus" ? "Switch to Premium" : "Switch to Plus"}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="min-h-[44px] rounded-[12px] border border-[var(--ink-hover)] bg-[var(--ink-hover)] px-4 text-xs font-semibold text-[var(--white)] hover:opacity-90"
                  >
                    Clear Selection
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Paid Subscription Tiers */}
          <section className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              MONTHLY PAID PLANS
            </p>
            <PaidPlanSelectorCards
              selectedTierId={tierId}
              onSelectTier={handleSelectTier}
            />
          </section>

          {/* Pay-Per-Plan Date Plan Passes (₹29 & ₹49) */}
          <section className="space-y-3 rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                  PAY-PER-PLAN DATE PASSES
                </p>
                <h2 className="text-lg font-semibold text-[var(--ink)]">
                  Single Date Plan Passes (₹29 – ₹49)
                </h2>
              </div>
              <Zap className="h-5 w-5 text-[var(--warning)]" />
            </div>

            <div className="space-y-2.5">
              {PAY_PER_PLAN_OPTIONS.map((pack) => (
                <div
                  key={pack.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {pack.title}
                    </p>
                    <p className="text-xs text-[var(--muted)]">{pack.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddPack(pack.id)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[var(--ink)] px-4 text-xs font-bold text-[var(--white)] hover:bg-[var(--ink-hover)]"
                  >
                    <CreditCard className="h-3.5 w-3.5 text-[var(--lime)]" />
                    <span>Select ₹{pack.priceInr}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* UI Activity Log */}
          <section className="space-y-3 rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[var(--blue)]" />
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Billing Preview Log
                </h2>
              </div>
              <span className="text-xs font-medium text-[var(--muted)]">
                {history.length} {history.length === 1 ? "entry" : "entries"}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="rounded-[14px] border border-dashed border-[var(--line)] bg-[var(--white)] px-4 py-4 text-xs text-[var(--muted)]">
                No selections yet. Pick Plus, Premium, or a Date Pass above to
                preview how plan state syncs across all flows.
              </p>
            ) : (
              <ul className="space-y-2">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--line)] bg-[var(--white)] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[var(--ink)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[var(--muted)]">
                        {item.method} · {formatDisplayDate(item.createdAt)} ·{" "}
                        <span className="font-mono">{item.referenceId}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--ink)]">
                        {item.amountInr > 0 ? `₹${item.amountInr}` : "—"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          item.status === "selected"
                            ? "bg-[var(--blue-soft)] text-[var(--ink)]"
                            : "bg-[var(--sage)] text-[var(--muted)]"
                        }`}
                      >
                        {item.status}
                      </span>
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
