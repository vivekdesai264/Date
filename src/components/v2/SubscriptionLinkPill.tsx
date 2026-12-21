"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, Sparkles } from "lucide-react";
import { getTierConfig, type SubscriptionTierId } from "@/config/plans";
import {
  readCachedSubscription,
  subscribeBillingUpdates,
  type SubscriptionRecord,
} from "@/services/billing";

export interface BillingSyncState {
  subscription: SubscriptionRecord | null;
  tierId: SubscriptionTierId | null;
  activeTierName: string | null;
  activeTierPrice: string | null;
  datePlanCredits: number;
  summaryLabel: string;
}

/**
 * Shared React hook that reads cached UI billing state inside useEffect and
 * keeps it synchronized across all flows via billing update events.
 */
export function useBillingStatus(): BillingSyncState {
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(
    null
  );

  useEffect(() => {
    const sync = () => {
      setSubscription(readCachedSubscription());
    };
    sync();
    return subscribeBillingUpdates(sync);
  }, []);

  const tierId =
    subscription?.status === "active" && subscription.tierId
      ? subscription.tierId
      : null;
  const activeTier = tierId ? getTierConfig(tierId) : null;
  const datePlanCredits = subscription?.datePlanCredits ?? 0;

  return {
    subscription,
    tierId,
    activeTierName: activeTier?.name ?? null,
    activeTierPrice: activeTier?.priceLabel ?? null,
    datePlanCredits,
    summaryLabel: activeTier
      ? `${activeTier.name} (${activeTier.priceLabel}/mo)`
      : "Paid Plans · ₹50 / ₹100",
  };
}

interface SubscriptionLinkPillProps {
  variant?: "light" | "dark" | "compact";
  className?: string;
}

/**
 * Consistent UI-only Subscription & Billing pill linking directly to /plans.
 */
export function SubscriptionLinkPill({
  variant = "light",
  className = "",
}: SubscriptionLinkPillProps) {
  const { activeTierName, activeTierPrice } = useBillingStatus();

  const label = activeTierName
    ? `${activeTierName} ${activeTierPrice}`
    : variant === "compact"
      ? "Plans"
      : "Subscription & Billing";

  const toneClass =
    variant === "dark"
      ? "border border-[var(--ink-border)] bg-[var(--ink-hover)] text-[var(--white)] hover:opacity-90"
      : activeTierName
        ? "border border-[var(--ink)] bg-[var(--lime)] text-[var(--ink)] hover:bg-[var(--lime-hover)]"
        : "border border-[var(--line)] bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]";

  return (
    <Link
      href="/plans"
      aria-label="Subscription and Billing"
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${toneClass} ${className}`}
    >
      {activeTierName ? (
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--ink)]" />
      ) : (
        <CreditCard
          className={`h-3.5 w-3.5 shrink-0 ${
            variant === "dark" ? "text-[var(--lime)]" : "text-[var(--blue)]"
          }`}
        />
      )}
      <span className="truncate">{label}</span>
    </Link>
  );
}
