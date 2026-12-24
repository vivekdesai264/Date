"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  CreditCard,
  HelpCircle,
  Receipt,
  Zap,
} from "lucide-react";
import { HelpSafetyDialog } from "@/components/auth/ProfileAccountMenu";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  PaidPlanSelectorCards,
  useBillingSync,
} from "@/components/v2/SubscriptionFlowSelector";
import {
  DISABLED_DEMO_MICRO_UNLOCKS,
  PAY_PER_PLAN_OPTIONS,
  getDatePlanPackConfig,
  getTierConfig,
  type DatePlanPackId,
  type SubscriptionTierId,
} from "@/config/plans";
import { pushNotificationV2 } from "@/lib/v2/date2V2State";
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
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const loadHistory = useCallback(() => {
    setLoadingHistory(true);
    setHistoryError(null);
    getBillingHistory()
      .then((entries) => {
        setHistory(entries);
      })
      .catch(() => {
        setHistoryError("Unable to load billing history right now.");
      })
      .finally(() => {
        setLoadingHistory(false);
      });
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, subscription?.updatedAt]);

  const handleSelectTier = (nextTierId: SubscriptionTierId) => {
    selectTier(nextTierId);
    const chosen = getTierConfig(nextTierId);
    pushNotificationV2({
      title: `Demo plan selected: ${chosen.name} (${chosen.priceLabel}/mo)`,
      message: "UI Demo only — no real payment was charged.",
      category: "system",
      href: "/plans",
    });
    setBannerNotice(
      `${chosen.name} (${chosen.priceLabel}/mo) selected in Demo mode. No real payment is charged.`
    );
  };

  const handleAddPack = (packId: DatePlanPackId) => {
    addDatePlanPass(packId);
    const pack = getDatePlanPackConfig(packId);
    pushNotificationV2({
      title: `Demo pass added: ${pack.title}`,
      message: `₹${pack.priceInr} Demo pass recorded in local preview state.`,
      category: "date_plan",
      href: "/plans",
    });
    setBannerNotice(
      `${pack.title} (₹${pack.priceInr}) Demo pass added to your session.`
    );
  };

  const handleClearSelection = () => {
    clearSelection();
    setBannerNotice("Paid plan selection cleared.");
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="plans"
        topBarTitle="Subscription & billing"
        eyebrow="YOUR SPACE"
        title="Subscription & billing"
        subtitle="Manage your plan, payment methods, and billing history."
      >
        <div className="space-y-5">
          {bannerNotice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
            >
              {bannerNotice}
            </div>
          )}

          {/* Two-column top layout: Plan & History on left, Payment & Help on right */}
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            {/* Left Column: Current Plan + Billing History */}
            <div className="min-w-0 space-y-5 lg:col-span-7">
              {/* Current Plan Pale Lime Card */}
              <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                      CURRENT PLAN
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-bold tracking-[-0.02em] text-[var(--d2-pale-lime-ink)]">
                        {activeTier ? activeTier.name : "Free"}
                      </h2>
                      {activeTier && (
                        <span className="rounded-full bg-[var(--d2-blue-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--d2-blue)]">
                          {activeTier.priceLabel}/mo · Demo
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="rounded-full bg-[var(--d2-lime)] px-3 py-1 text-[11px] font-bold text-[var(--d2-ink-on-lime)]">
                    Active
                  </span>
                </div>

                <p className="mt-2 text-xs text-[var(--d2-pale-lime-muted)]">
                  {activeTier
                    ? `Demo preview active · Next renewal placeholder: ${formatDisplayDate(
                        subscription?.nextBillingDate ?? null
                      )}`
                    : "Discover matches, send likes, and chat on the Free tier. Choose Basic (₹50/mo) or Pro (₹100/mo) below to preview Demo perks."}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[var(--d2-pale-lime-ink)]">
                  <span className="inline-flex items-center gap-1">
                    <Check className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                    Discover matches
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Check className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                    Send likes
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Check className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                    Date Plan passes: {datePlanCredits}
                  </span>
                </div>

                {activeTier && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectTier(tierId === "plus" ? "premium" : "plus")
                      }
                      className="min-h-[44px] rounded-[10px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                    >
                      {tierId === "plus"
                        ? "Switch to Pro"
                        : "Switch to Basic"}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      className="min-h-[44px] rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                    >
                      Clear Selection
                    </button>
                  </div>
                )}
              </section>

              {/* Billing History */}
              <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-[var(--d2-blue)]" />
                    <h2 className="text-base font-bold text-[var(--d2-ink)]">
                      Billing history
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-[var(--d2-muted)]">
                    {history.length}{" "}
                    {history.length === 1 ? "entry" : "entries"} ·{" "}
                    <Link
                      href="/plans/ledger"
                      className="font-semibold text-[var(--d2-blue)] hover:underline"
                    >
                      Open ledger &amp; mandates
                    </Link>
                  </span>
                </div>

                {loadingHistory ? (
                  <p className="text-xs font-medium text-[var(--d2-muted)]">
                    Loading billing history...
                  </p>
                ) : historyError ? (
                  <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[var(--d2-danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-danger)]">
                    <span>{historyError}</span>
                    <button
                      type="button"
                      onClick={loadHistory}
                      className="underline"
                    >
                      Retry
                    </button>
                  </div>
                ) : history.length === 0 ? (
                  <div className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-4">
                    <p className="text-xs font-semibold text-[var(--d2-ink)]">
                      No invoices yet
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                      Your Demo log appears here after you select Basic, Pro,
                      or a Date Pass below.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {history.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--d2-ink)]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[var(--d2-muted)]">
                            {item.method} · {formatDisplayDate(item.createdAt)}{" "}
                            · <span className="font-mono">{item.referenceId}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold tabular-nums text-[var(--d2-ink)]">
                            {item.amountInr > 0 ? `₹${item.amountInr}` : "—"}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              item.status === "selected"
                                ? "bg-[var(--d2-blue-soft)] text-[var(--d2-blue)]"
                                : "bg-[var(--d2-card)] text-[var(--d2-muted)]"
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

            {/* Right Column: Payment Methods + Need Help */}
            <div className="min-w-0 space-y-5 lg:col-span-5">
              {/* Payment Methods (No Add payment method; Payments disabled notice) */}
              <section className="space-y-2.5 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[var(--d2-blue)]" />
                  <h2 className="text-base font-bold text-[var(--d2-ink)]">
                    Payment methods
                  </h2>
                </div>
                <div className="rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3.5">
                  <p className="text-xs font-semibold text-[var(--d2-ink)]">
                    Payments are not enabled yet (Demo)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                    Plan and pass selections run in local Demo preview mode
                    without charging a payment method.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href="/plans/ledger" className="v2-btn-secondary text-xs">
                      <Receipt className="h-3.5 w-3.5" />
                      <span>Billing Ledger &amp; Mandates</span>
                    </Link>
                    {history[0] && (
                      <Link
                        href={`/plans/confirmation?ref=${encodeURIComponent(
                          history[0].referenceId
                        )}`}
                        className="v2-btn-secondary text-xs"
                      >
                        <span>Latest Demo Receipt</span>
                      </Link>
                    )}
                  </div>
                </div>
              </section>

              {/* Need Help? (Reuses Help & Safety Modal) */}
              <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  Need help?
                </h2>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 text-left transition-colors hover:bg-[var(--d2-pale-lime)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <HelpCircle className="h-5 w-5 shrink-0 text-[var(--d2-blue)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--d2-ink)]">
                        Contact support
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--d2-muted)]">
                        Get help with a plan or account question.
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--d2-muted)]" />
                </button>
              </section>
            </div>
          </div>

          {/* Monthly Paid Plans */}
          <section className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
              MONTHLY PAID PLANS (UI PREVIEW)
            </p>
            <PaidPlanSelectorCards
              selectedTierId={tierId}
              onSelectTier={handleSelectTier}
            />
          </section>

          {/* Pay-Per-Plan Date Plan Passes (₹29 & ₹49) */}
          <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                  PAY-PER-PLAN DATE PASSES
                </p>
                <h2 className="mt-0.5 text-base font-bold text-[var(--d2-ink)]">
                  Single Date Plan Passes (₹29 – ₹49)
                </h2>
              </div>
              <Zap className="h-5 w-5 text-[var(--d2-blue)]" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PAY_PER_PLAN_OPTIONS.map((pack) => (
                <div
                  key={pack.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--d2-ink)]">
                      {pack.title}
                    </p>
                    <p className="text-xs text-[var(--d2-muted)]">
                      {pack.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddPack(pack.id)}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Select Demo ₹{pack.priceInr}</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                ADD-ON PASSES (DEMO PREVIEW)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {DISABLED_DEMO_MICRO_UNLOCKS.map((addon) => (
                  <div
                    key={addon.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4 opacity-80"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--d2-ink)]">
                          {addon.title}
                        </p>
                        <span className="rounded-full bg-[var(--d2-card)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--d2-muted)]">
                          {addon.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                        {addon.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="inline-flex min-h-[44px] shrink-0 cursor-not-allowed items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 text-xs font-bold text-[var(--d2-muted)]"
                    >
                      <span>₹{addon.priceInr} · Demo</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <HelpSafetyDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      </AppShellV2>
    </OnboardingGuard>
  );
}
