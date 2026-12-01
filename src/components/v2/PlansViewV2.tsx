"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  CreditCard,
  Info,
  Receipt,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  getTierConfig,
  type DatePlanPackConfig,
  type DatePlanPackId,
  type SubscriptionTierConfig,
  type SubscriptionTierId,
} from "@/config/plans";
import {
  clearPreviewTier,
  getBillingShowcaseData,
  selectPreviewDatePlanPack,
  selectPreviewTier,
  subscribeBillingUpdates,
  type BillingHistoryEntry,
  type SubscriptionRecord,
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
  const [tiers, setTiers] = useState<readonly SubscriptionTierConfig[]>([]);
  const [packs, setPacks] = useState<readonly DatePlanPackConfig[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(
    null
  );
  const [history, setHistory] = useState<BillingHistoryEntry[]>([]);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  useEffect(() => {
    const syncSnapshot = () => {
      const snapshot = getBillingShowcaseData();
      setTiers(snapshot.tiers);
      setPacks(snapshot.datePlanPacks);
      setSubscription(snapshot.subscription);
      setHistory(snapshot.history);
    };
    syncSnapshot();
    return subscribeBillingUpdates(syncSnapshot);
  }, []);

  const handleSelectPreviewTier = (tierId: SubscriptionTierId) => {
    const updated = selectPreviewTier(tierId);
    setSubscription(updated.subscription);
    setHistory(updated.history);
    const tier = getTierConfig(tierId);
    setBannerNotice(
      `UI Preview updated to ${tier.name} (${tier.priceLabel}/month). Payment processing is not connected yet.`
    );
  };

  const handleClearPreviewTier = () => {
    const updated = clearPreviewTier();
    setSubscription(updated.subscription);
    setHistory(updated.history);
    setBannerNotice(
      "Cleared preview plan selection. No paid tier is currently selected."
    );
  };

  const handlePreviewDatePack = (packId: DatePlanPackId) => {
    const updated = selectPreviewDatePlanPack(packId);
    setSubscription(updated.subscription);
    setHistory(updated.history);
    const pack = packs.find((p) => p.id === packId);
    setBannerNotice(
      `UI Preview: Added 1 credit from ${pack?.title ?? "Date Plan pass"} (₹${pack?.priceInr ?? 29}). No payment was processed.`
    );
  };

  const currentTierId =
    subscription?.status === "active" ? subscription.tierId : null;
  const activeTierConfig = currentTierId ? getTierConfig(currentTierId) : null;

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        eyebrow="SUBSCRIPTION & BILLING"
        title="Plans & Billing Showcase"
        subtitle="Paid ₹50 & ₹100 monthly plans and ₹29–₹49 Date Plan passes. Display-only preview while billing backend is paused."
        backHref="/home"
      >
        <div className="mx-auto max-w-3xl space-y-5">
          {/* UI-Only Showcase Notice */}
          <div className="flex items-start gap-3 rounded-[20px] border border-[#B8DDF0] bg-[#E8F4F8] px-4 py-3.5 text-xs text-[#1C2134]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F39CE]" />
            <div>
              <p className="font-bold">
                Display-Only Mode · No Live Payment Execution
              </p>
              <p className="mt-0.5 text-[#505A78]">
                Plan cards and billing info below are UI showcase placeholders.
                No real payments, UPI AutoPay mandates, or backend billing APIs
                are wired yet.
              </p>
            </div>
          </div>

          {bannerNotice && (
            <div className="rounded-[16px] border border-[#2ED8C8] bg-[#D6EEF8] px-4 py-3 text-xs font-semibold text-[#1C2134]">
              {bannerNotice}
            </div>
          )}

          {/* Current Subscription Summary Card */}
          <section className="rounded-[24px] border border-[#1C2134] bg-[#1C2134] p-5 text-white sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7DE8E8]">
                  SUBSCRIPTION STATUS (UI PREVIEW)
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold">
                    {activeTierConfig
                      ? `${activeTierConfig.name} Plan`
                      : "No Paid Plan Selected"}
                  </h2>
                  {activeTierConfig && (
                    <>
                      <span className="rounded-full bg-[#2ED8C8] px-2.5 py-0.5 text-xs font-bold text-[#1C2134]">
                        {activeTierConfig.priceLabel}/mo
                      </span>
                      <span className="rounded-full bg-[#2A304A] px-2.5 py-0.5 text-[11px] font-semibold text-[#7DE8E8]">
                        Preview Active
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[#E8EAFO]">
                  {activeTierConfig
                    ? `Sample renewal date: ${formatDisplayDate(
                        subscription?.nextBillingDate ?? null
                      )} · Cycle: ${subscription?.billingCycleLabel ?? "Monthly"}`
                    : "Select Plus (₹50/mo) or Premium (₹100/mo) below to preview paid features across flows."}
                </p>
                <p className="mt-1 text-xs text-[#7DE8E8]">
                  Preview Date Plan passes available:{" "}
                  {subscription?.datePlanCredits ?? 0}
                </p>
              </div>

              {activeTierConfig && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectPreviewTier(
                        currentTierId === "plus" ? "premium" : "plus"
                      )
                    }
                    className="min-h-[48px] rounded-[12px] bg-[#2ED8C8] px-4 text-xs font-bold text-[#1C2134] hover:bg-[#7DE8E8]"
                  >
                    {currentTierId === "plus"
                      ? "Preview Premium (₹100)"
                      : "Switch to Plus (₹50)"}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearPreviewTier}
                    className="min-h-[48px] rounded-[12px] border border-[#2A304A] bg-[#22283F] px-4 text-xs font-semibold text-white hover:bg-[#2A304A]"
                  >
                    Clear Preview
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Paid Subscription Tiers Only */}
          <section className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6D80]">
              PAID MONTHLY PLANS
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {tiers.map((tier) => {
                const isCurrent = currentTierId === tier.id;
                const cardStyle =
                  tier.id === "premium"
                    ? "bg-[#D6EEF8] border-[#1C2134]"
                    : "bg-[#E8F4F8] border-[#1C2134]";

                return (
                  <div
                    key={tier.id}
                    className={`flex flex-col justify-between rounded-[24px] border p-5 transition-all ${cardStyle}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[#1C2134]">
                          {tier.name}
                        </h3>
                        {isCurrent ? (
                          <span className="rounded-full bg-[#2ED8C8] px-2.5 py-0.5 text-[10px] font-bold text-[#1C2134]">
                            Selected
                          </span>
                        ) : (
                          tier.badge && (
                            <span className="rounded-full bg-[#1C2134] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              {tier.badge}
                            </span>
                          )
                        )}
                      </div>

                      <p className="mt-2 text-2xl font-extrabold text-[#1C2134]">
                        {tier.priceLabel}
                        <span className="ml-1 text-xs font-medium text-[#505A78]">
                          {tier.cadence}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-[#505A78]">
                        {tier.description}
                      </p>

                      <ul className="mt-4 space-y-2 text-xs text-[#1C2134]">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2ED8C8]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => handleSelectPreviewTier(tier.id)}
                      className={`mt-5 min-h-[48px] w-full rounded-[14px] px-4 text-xs font-bold transition-colors ${
                        isCurrent
                          ? "cursor-default border border-[#B8DDF0] bg-white text-[#505A78]"
                          : "bg-[#1C2134] text-white hover:bg-[#2A304A]"
                      }`}
                    >
                      {isCurrent
                        ? "Selected in UI Preview ✓"
                        : `Preview ${tier.name} (${tier.priceLabel}/mo)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Pay-Per-Plan Date Plan Showcase (₹29 & ₹49) */}
          <section className="space-y-3 rounded-[24px] border border-[#B8DDF0] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6D80]">
                  PAY-PER-PLAN DATE PASSES
                </p>
                <h2 className="text-lg font-semibold text-[#1C2134]">
                  Single Date Plan Options (₹29 – ₹49)
                </h2>
              </div>
              <Zap className="h-5 w-5 text-[#F8A46A]" />
            </div>

            <div className="space-y-2.5">
              {packs.map((pack) => (
                <div
                  key={pack.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E8F4F8] bg-[#FBFBFB] p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C2134]">
                      {pack.title}
                    </p>
                    <p className="text-xs text-[#505A78]">{pack.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePreviewDatePack(pack.id)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[14px] bg-[#1C2134] px-4 text-xs font-bold text-white hover:bg-[#2A304A]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#7DE8E8]" />
                    <span>Preview ₹{pack.priceInr} Pass</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Static / Mock Billing Info Showcase */}
          <section className="space-y-3 rounded-[24px] border border-[#B8DDF0] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[#4F39CE]" />
                <h2 className="text-base font-semibold text-[#1C2134]">
                  Billing Info &amp; Sample Statement
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F4F8] px-2.5 py-1 text-[11px] font-semibold text-[#1C2134]">
                <CreditCard className="h-3 w-3 text-[#4F39CE]" />
                <span>UI Showcase</span>
              </span>
            </div>

            <ul className="space-y-2">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E8F4F8] bg-[#FBFBFB] px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1C2134]">{item.title}</p>
                    <p className="mt-0.5 text-[#505A78]">
                      {item.method} · {formatDisplayDate(item.createdAt)} ·{" "}
                      <span className="font-mono">{item.referenceId}</span>
                    </p>
                    {item.note && (
                      <p className="mt-0.5 text-[11px] text-[#505A78]">
                        {item.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#1C2134]">
                      ₹{item.amountInr}
                    </span>
                    <span className="rounded-full bg-[#D6EEF8] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1C2134]">
                      {item.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[#6B6D80]">
            <ShieldCheck className="h-4 w-4 text-[#2ED8C8]" />
            <span>
              UI-only billing display. Payment capture and Razorpay webhooks
              will be connected in a future backend phase.
            </span>
          </p>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
