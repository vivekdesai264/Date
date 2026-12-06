"use client";

import React, { useState } from "react";
import { AlertCircle, CreditCard, Sparkles, Zap } from "lucide-react";
import {
  PaidPlanSelectorCards,
  useBillingSync,
} from "@/components/v2/SubscriptionFlowSelector";
import { PAY_PER_PLAN_OPTIONS, getTierConfig } from "@/config/plans";

interface BillingSubscriptionSectionProps {
  isDark?: boolean;
}

export function BillingSubscriptionSection({
  isDark = false,
}: BillingSubscriptionSectionProps) {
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
      </div>
    </div>
  );
}
