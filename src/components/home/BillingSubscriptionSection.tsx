"use client";

<<<<<<< HEAD
import React, { useState } from "react";
import { AlertCircle, CreditCard, Sparkles, Zap } from "lucide-react";
import {
  PaidPlanSelectorCards,
  useBillingSync,
} from "@/components/v2/SubscriptionFlowSelector";
import { PAY_PER_PLAN_OPTIONS, getTierConfig } from "@/config/plans";
=======
import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CreditCard,
  Sparkles,
  Zap,
} from "lucide-react";
import { SUBSCRIPTION_TIERS } from "@/config/plans";
import {
  readCachedSubscription,
  subscribeBillingUpdates,
  type SubscriptionRecord,
} from "@/services/billing";
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1

interface BillingSubscriptionSectionProps {
  isDark?: boolean;
}

const SAMPLE_LEDGER = [
  {
    id: "PREVIEW-DATE2-1042",
    date: "2026-11-20",
    service: "Curated Date Plan + Venue Perks (Showcase)",
    amount: 49,
    method: "UPI (Display Only)",
  },
  {
    id: "PREVIEW-DATE2-1038",
    date: "2026-11-12",
    service: "Plus Plan · Monthly (Showcase)",
    amount: 50,
    method: "UPI AutoPay (Display Only)",
  },
] as const;

export function BillingSubscriptionSection({
  isDark = false,
}: BillingSubscriptionSectionProps) {
<<<<<<< HEAD
  const { activeTier, tierId, datePlanCredits, selectTier, addDatePlanPass } =
    useBillingSync();
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 font-sans">
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
          isDark
            ? "border-[var(--ink-hover)] bg-[var(--ink)] text-[var(--white)]"
            : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]"
        }`}
      >
        <span className="inline-flex items-center gap-2 font-semibold">
          <AlertCircle className="h-4 w-4 text-[var(--blue)]" />
          <span>
            Paid plans &amp; passes (UI-only preview · No live gateway charges).
            Date Plan passes: {datePlanCredits}
          </span>
        </span>
        <span className="rounded-full bg-[var(--ink)] px-3 py-1 font-bold text-[var(--lime)]">
          {activeTier
            ? `Selected: ${activeTier.name} (${activeTier.priceLabel}/mo)`
            : "Paid Plans Only"}
        </span>
      </div>

      {notice && (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--lime-soft)] px-4 py-3 text-xs font-bold text-[var(--ink)]">
          {notice}
        </div>
      )}

      <PaidPlanSelectorCards
        selectedTierId={tierId}
        onSelectTier={(nextTier) => {
          selectTier(nextTier);
          const chosen = getTierConfig(nextTier);
          setNotice(`${chosen.name} (${chosen.priceLabel}/mo) selected.`);
        }}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PAY_PER_PLAN_OPTIONS.map((pack, idx) => (
          <div
            key={pack.id}
            className={`flex items-center justify-between rounded-2xl border p-4 ${
              isDark
                ? "border-[var(--ink-hover)] bg-[var(--ink)] text-[var(--white)]"
                : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]"
            }`}
          >
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold">
                {idx === 0 ? (
                  <Sparkles className="h-4 w-4 text-[var(--blue)]" />
                ) : (
                  <Zap className="h-4 w-4 text-[var(--blue)]" />
                )}
                <span>{pack.title}</span>
              </p>
              <p className="text-xs opacity-75">{pack.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                addDatePlanPass(pack.id);
                setNotice(`${pack.title} (₹${pack.priceInr}) preview pass added.`);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--lime)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>₹{pack.priceInr}</span>
            </button>
          </div>
        ))}
=======
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(
    null
  );

  useEffect(() => {
    const sync = () => setSubscription(readCachedSubscription());
    sync();
    return subscribeBillingUpdates(sync);
  }, []);

  const currentTierLabel =
    subscription?.status === "active" && subscription.tierId
      ? subscription.tierId === "premium"
        ? "Premium (₹100/mo)"
        : "Plus (₹50/mo)"
      : "No Paid Plan Selected";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 font-sans">
      {/* Display-Only Billing Notice */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
          isDark
            ? "border-[#2A304A] bg-[#16182A] text-[#E8EAFO]"
            : "border-[#B8DDF0] bg-[#E8F4F8] text-[#1C2134]"
        }`}
      >
        <span className="inline-flex items-center gap-2 font-semibold">
          <AlertCircle className="h-4 w-4 text-[#4F39CE]" />
          <span>
            Subscription &amp; Billing Showcase (UI Only): Paid plans and pass
            cards shown below are static display previews.
          </span>
        </span>
        <span className="rounded-full bg-[#1C2134] px-3 py-1 font-bold text-[#7DE8E8]">
          Status: {currentTierLabel}
        </span>
      </div>

      {/* Paid Subscription Tiers Only */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {SUBSCRIPTION_TIERS.map((tier) => {
          const isCurrent =
            subscription?.status === "active" && subscription.tierId === tier.id;
          return (
            <div
              key={tier.id}
              className={`flex flex-col justify-between rounded-3xl border p-5 ${
                isCurrent
                  ? "border-[#2ED8C8] ring-2 ring-[#2ED8C8]/25"
                  : isDark
                    ? "border-[#2A304A]"
                    : "border-[#E2E5EF]"
              } ${
                isDark ? "bg-[#16182A] text-white" : "bg-white text-[#1C2134]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold">{tier.name}</h2>
                  {tier.badge && (
                    <span className="rounded-full bg-[#1C2134] px-2.5 py-0.5 text-[10px] font-bold text-[#7DE8E8]">
                      {tier.badge}
                    </span>
                  )}
                </div>
                <p className="mt-2">
                  <span className="text-2xl font-extrabold">
                    {tier.priceLabel}
                  </span>{" "}
                  <span className="text-xs opacity-70">{tier.cadence}</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#2ED8C8]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className={`mt-5 flex min-h-[42px] w-full items-center justify-center rounded-xl px-4 py-2 text-xs font-bold ${
                  isCurrent
                    ? "bg-[#E8F4F8] text-[#1C2134]"
                    : "bg-[#1C2134] text-white"
                }`}
              >
                {isCurrent
                  ? "Selected in UI Preview"
                  : `${tier.name} · ${tier.priceLabel}/mo`}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pay-Per-Plan Date Passes Display */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div
          className={`flex items-center justify-between rounded-2xl border p-4 ${
            isDark
              ? "border-[#2A304A] bg-[#16182A] text-white"
              : "border-[#B8DDF0] bg-[#E8F4F8] text-[#1C2134]"
          }`}
        >
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Sparkles className="h-4 w-4 text-[#2ED8C8]" />
              <span>Single Date Plan</span>
            </p>
            <p className="text-xs opacity-75">
              1 curated AI date itinerary with stop voting
            </p>
          </div>
          <span className="rounded-xl bg-[#2ED8C8] px-4 py-2 text-xs font-bold text-[#1C2134]">
            ₹29 Pass
          </span>
        </div>

        <div
          className={`flex items-center justify-between rounded-2xl border p-4 ${
            isDark
              ? "border-[#2A304A] bg-[#16182A] text-white"
              : "border-[#B8DDF0] bg-[#E8F4F8] text-[#1C2134]"
          }`}
        >
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Zap className="h-4 w-4 text-[#2ED8C8]" />
              <span>Curated Date Plan + Venue Perks</span>
            </p>
            <p className="text-xs opacity-75">
              Itinerary with partner venue perks &amp; refinements
            </p>
          </div>
          <span className="rounded-xl bg-[#1C2134] px-4 py-2 text-xs font-bold text-white">
            ₹49 Pass
          </span>
        </div>
      </div>

      {/* Sample Billing Ledger Showcase */}
      <div
        className={`rounded-3xl border p-5 ${
          isDark
            ? "border-[#2A304A] bg-[#16182A] text-white"
            : "border-[#E2E5EF] bg-white text-[#1C2134]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E5EF]/50 pb-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <CreditCard className="h-4 w-4 text-[#2ED8C8]" />
              <span>Sample Billing Statement (Display Only)</span>
            </h3>
            <p className="text-xs opacity-70">
              Preview layout for invoices and UPI AutoPay references.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E5EF]/50 opacity-70">
                <th className="py-2 pr-3">Reference</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3">Method</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E5EF]/40">
              {SAMPLE_LEDGER.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-3 font-mono font-semibold">
                    {row.id}
                  </td>
                  <td className="py-2.5 pr-3">{row.date}</td>
                  <td className="py-2.5 pr-3 font-semibold">{row.service}</td>
                  <td className="py-2.5 pr-3">{row.method}</td>
                  <td className="py-2.5 text-right font-bold">
                    ₹{row.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
      </div>
    </div>
  );
}
