"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CreditCard, Sparkles, X, Zap } from "lucide-react";
import {
  PAY_PER_PLAN_OPTIONS,
  SUBSCRIPTION_TIERS,
  getTierConfig,
  type DatePlanPackId,
  type SubscriptionTierConfig,
  type SubscriptionTierId,
} from "@/config/plans";
import {
  clearSelectedSubscription,
  readCachedSubscription,
  selectDatePlanPack,
  selectSubscriptionPlan,
  subscribeBillingUpdates,
  type SubscriptionRecord,
} from "@/services/billing";

export interface BillingSyncState {
  subscription: SubscriptionRecord | null;
  tierId: SubscriptionTierId | null;
  activeTier: SubscriptionTierConfig | null;
  datePlanCredits: number;
  selectTier: (tierId: SubscriptionTierId) => void;
  addDatePlanPass: (packId: DatePlanPackId) => void;
  clearSelection: () => void;
}

/**
 * Synchronizes local UI-only Subscription & Billing state across all user flows.
 */
export function useBillingSync(): BillingSyncState {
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

  return {
    subscription,
    tierId,
    activeTier: tierId ? getTierConfig(tierId) : null,
    datePlanCredits: subscription?.datePlanCredits ?? 0,
    selectTier: (nextTierId) => {
      const next = selectSubscriptionPlan(nextTierId);
      setSubscription(next.subscription);
    },
    addDatePlanPass: (packId) => {
      const next = selectDatePlanPack(packId);
      setSubscription(next.subscription);
    },
    clearSelection: () => {
      const next = clearSelectedSubscription();
      setSubscription(next.subscription);
    },
  };
}

interface PaidPlanSelectorCardsProps {
  selectedTierId: SubscriptionTierId | null;
  onSelectTier: (tierId: SubscriptionTierId) => void;
  compact?: boolean;
}

/**
 * Display-only paid subscription cards (Plus ₹50/mo & Premium ₹100/mo).
 */
export function PaidPlanSelectorCards({
  selectedTierId,
  onSelectTier,
  compact = false,
}: PaidPlanSelectorCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {SUBSCRIPTION_TIERS.map((tier) => {
        const isCurrent = selectedTierId === tier.id;
        const cardStyle = isCurrent
          ? "border-[var(--d2-ink,var(--ink))] bg-[var(--d2-lime,var(--lime))] text-[var(--d2-ink-on-lime,var(--ink))]"
          : tier.id === "premium"
            ? "border-[var(--d2-hairline,var(--line))] bg-[var(--d2-pale-lime,var(--lime-soft))] text-[var(--d2-pale-lime-ink,var(--ink))]"
            : "border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] text-[var(--d2-ink,var(--ink))]";
        const mutedTone = isCurrent
          ? "text-[var(--d2-ink-on-lime,var(--ink))] opacity-75"
          : "text-[var(--d2-muted,var(--muted))]";
        const checkTone = isCurrent
          ? "text-[var(--d2-blue-on-lime,var(--blue))]"
          : "text-[var(--d2-blue,var(--blue))]";

        return (
          <div
            key={tier.id}
            className={`flex flex-col justify-between rounded-[20px] border transition-colors ${
              compact ? "p-4" : "p-5"
            } ${cardStyle}`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold">
                  {tier.name}
                </h3>
                {isCurrent ? (
                  <span className="rounded-full bg-[var(--d2-blue-on-lime,var(--blue))] px-2.5 py-0.5 text-[10px] font-bold text-[var(--d2-on-dark,var(--white))]">
                    Selected
                  </span>
                ) : (
                  tier.badge && (
                    <span className="rounded-full bg-[var(--d2-lime,var(--lime))] px-2.5 py-0.5 text-[10px] font-bold text-[var(--d2-ink-on-lime,var(--ink))]">
                      {tier.badge}
                    </span>
                  )
                )}
              </div>

              <p className="mt-2 text-2xl font-extrabold tabular-nums">
                {tier.priceLabel}
                <span className={`ml-1 text-xs font-medium ${mutedTone}`}>
                  {tier.cadence}
                </span>
              </p>
              <p className="mt-1 text-xs">{tier.description}</p>

              <ul className="mt-3.5 space-y-1.5 text-xs">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${checkTone}`} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectTier(tier.id)}
              className={`mt-4 min-h-[44px] w-full rounded-[12px] px-4 text-xs font-bold transition-colors ${
                isCurrent
                  ? "border border-[var(--d2-ink-on-lime,var(--ink))] bg-[var(--d2-card,var(--white))] text-[var(--d2-ink,var(--ink))]"
                  : "bg-[var(--d2-lime,var(--lime))] text-[var(--d2-ink-on-lime,var(--ink))] hover:bg-[var(--d2-lime-hover,var(--lime-hover))]"
              }`}
            >
              {isCurrent
                ? `${tier.name} Selected ✓`
                : `Choose ${tier.name} (${tier.priceLabel}/mo)`}
            </button>
          </div>
        );
      })}
    </div>
  );
}

interface SubscriptionFlowModalProps {
  open: boolean;
  onClose: () => void;
  showFullPlansLink?: boolean;
}

export function SubscriptionFlowModal({
  open,
  onClose,
  showFullPlansLink = true,
}: SubscriptionFlowModalProps) {
  const {
    tierId,
    activeTier,
    datePlanCredits,
    selectTier,
    addDatePlanPass,
  } = useBillingSync();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setNotice(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Subscription and Billing"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-5 text-[var(--ink)] shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--blue)]">
              SUBSCRIPTION &amp; BILLING
            </p>
            <h2 className="mt-1 text-xl font-bold text-[var(--ink)]">
              {activeTier
                ? `Current Plan: ${activeTier.name} (${activeTier.priceLabel}/mo)`
                : "Select a Paid Plan"}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              UI preview selector · No payment gateway charges applied yet. Date
              Plan passes available: {datePlanCredits}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Subscription and Billing"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {notice && (
          <div className="rounded-[12px] border border-[var(--line)] bg-[var(--lime-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink)]">
            {notice}
          </div>
        )}

        <PaidPlanSelectorCards
          compact
          selectedTierId={tierId}
          onSelectTier={(nextId) => {
            selectTier(nextId);
            const chosen = getTierConfig(nextId);
            setNotice(
              `${chosen.name} (${chosen.priceLabel}/mo) selected in your current flow.`
            );
          }}
        />

        <div className="rounded-[18px] border border-[var(--line)] bg-[var(--sage)] p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink)]">
              PAY-PER-PLAN DATE PASSES
            </p>
            <Zap className="h-4 w-4 text-[var(--warning)]" />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {PAY_PER_PLAN_OPTIONS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => {
                  addDatePlanPass(pack.id);
                  setNotice(`${pack.title} (₹${pack.priceInr}) preview pass added.`);
                }}
                className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--line)] bg-[var(--white)] px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--lime-soft)]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[var(--ink)]">
                    {pack.title}
                  </p>
                  <p className="truncate text-[11px] text-[var(--muted)]">
                    ₹{pack.priceInr} single pass
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--ink)] px-2.5 py-1 text-[11px] font-bold text-[var(--white)]">
                  +₹{pack.priceInr}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {showFullPlansLink ? (
            <Link
              href="/plans"
              onClick={onClose}
              className="text-xs font-bold text-[var(--blue)] hover:underline"
            >
              Open full Subscription &amp; Billing page →
            </Link>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-[12px] bg-[var(--ink)] px-5 text-xs font-bold text-[var(--white)] hover:bg-[var(--ink-hover)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

interface SubscriptionLinkPillProps {
  variant?: "light" | "dark" | "compact";
  showFullPlansLink?: boolean;
  className?: string;
}

/**
 * Interactive Subscription & Billing pill exposed across all user flows.
 */
export function SubscriptionLinkPill({
  variant = "light",
  showFullPlansLink = true,
  className = "",
}: SubscriptionLinkPillProps) {
  const { activeTier } = useBillingSync();
  const [modalOpen, setModalOpen] = useState(false);

  const label = activeTier
    ? `${activeTier.name} ${activeTier.priceLabel}`
    : variant === "compact"
      ? "Plans"
      : "Subscription & Billing";

  const toneClass =
    variant === "dark"
      ? "border border-[var(--ink-hover)] bg-[var(--ink-hover)] text-[var(--white)] hover:opacity-90"
      : activeTier
        ? "border border-[var(--ink)] bg-[var(--lime)] text-[var(--ink)] hover:bg-[var(--lime-hover)]"
        : "border border-[var(--line)] bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]";

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label="Subscription and Billing"
        className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors sm:px-3.5 sm:py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${toneClass} ${className}`}
      >
        {activeTier ? (
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--ink)]" />
        ) : (
          <CreditCard
            className={`h-3.5 w-3.5 shrink-0 ${
              variant === "dark" ? "text-[var(--lime)]" : "text-[var(--blue)]"
            }`}
          />
        )}
        <span className="max-w-[92px] truncate sm:max-w-[160px]">{label}</span>
      </button>

      <SubscriptionFlowModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        showFullPlansLink={showFullPlansLink}
      />
    </>
  );
}
