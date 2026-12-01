"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CreditCard,
  Loader2,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  getTierConfig,
  type CheckoutTargetId,
  type DatePlanPackConfig,
  type DatePlanPackId,
  type SubscriptionTierConfig,
  type SubscriptionTierId,
} from "@/config/plans";
import {
  cancelSubscription,
  confirmMandate,
  getBillingHistory,
  getPlans,
  getSubscription,
  purchaseDatePlan,
  startCheckout,
  type BillingHistoryEntry,
  type CheckoutSession,
  type SubscriptionRecord,
} from "@/services/billing";

type CheckoutStage = "idle" | "sheet" | "processing" | "success" | "failed";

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
  const [loading, setLoading] = useState(true);

  const [checkoutSession, setCheckoutSession] =
    useState<CheckoutSession | null>(null);
  const [checkoutStage, setCheckoutStage] = useState<CheckoutStage>("idle");
  const [upiId, setUpiId] = useState("member@okaxis");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadBilling() {
      setLoading(true);
      try {
        const [plansRes, subRes, histRes] = await Promise.all([
          getPlans(),
          getSubscription(),
          getBillingHistory(),
        ]);
        if (!active) return;
        setTiers(plansRes.tiers);
        setPacks(plansRes.datePlanPacks);
        setSubscription(subRes);
        setHistory(histRes);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadBilling();
    return () => {
      active = false;
    };
  }, []);

  const refreshBillingState = async () => {
    const [subRes, histRes] = await Promise.all([
      getSubscription(),
      getBillingHistory(),
    ]);
    setSubscription(subRes);
    setHistory(histRes);
  };

  const handleOpenCheckout = async (targetId: CheckoutTargetId) => {
    if (targetId === "free") {
      setCancelConfirmOpen(true);
      return;
    }
    setBannerNotice(null);
    setCheckoutMessage(null);
    setSimulateFailure(false);
    const session = await startCheckout(targetId);
    setCheckoutSession(session);
    setCheckoutStage("sheet");
  };

  const handleAuthorizeCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutSession) return;
    const cleanUpi = upiId.trim() || "member@okaxis";
    setCheckoutStage("processing");
    setCheckoutMessage(null);

    if (checkoutSession.kind === "date_plan") {
      const res = await purchaseDatePlan({
        session: checkoutSession,
        packId: checkoutSession.planId as DatePlanPackId,
        upiId: cleanUpi,
        simulateFailure,
      });
      await refreshBillingState();
      if (res.ok) {
        setCheckoutStage("success");
        setCheckoutMessage(
          `${checkoutSession.title} unlocked. 1 Date Plan credit added to your account.`
        );
      } else {
        setCheckoutStage("failed");
        setCheckoutMessage(res.errorMessage ?? "Payment authorization failed.");
      }
      return;
    }

    const res = await confirmMandate({
      session: checkoutSession,
      planId: checkoutSession.planId as SubscriptionTierId,
      upiId: cleanUpi,
      simulateFailure,
    });
    await refreshBillingState();
    if (res.ok) {
      setCheckoutStage("success");
      setCheckoutMessage(
        `${checkoutSession.title} is now active via Razorpay UPI AutoPay.`
      );
    } else {
      setCheckoutStage("failed");
      setCheckoutMessage(
        res.errorMessage ??
          "UPI AutoPay mandate failed. Grace period active."
      );
    }
  };

  const handleCancelSubscription = async () => {
    if (cancelling) return;
    setCancelling(true);
    try {
      const updated = await cancelSubscription();
      setSubscription(updated);
      setHistory(await getBillingHistory());
      setCancelConfirmOpen(false);
      setBannerNotice("Subscription cancelled. Your account is on the Free tier.");
    } finally {
      setCancelling(false);
    }
  };

  const currentTierId: SubscriptionTierId = subscription?.tierId ?? "free";
  const activeTierConfig = getTierConfig(currentTierId);
  const isPaidActive =
    currentTierId !== "free" && subscription?.status === "active";
  const isPastDue = subscription?.status === "past_due";

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        eyebrow="SUBSCRIPTION & BILLING"
        title="Plans & Passes"
        subtitle="Transparent ₹50 & ₹100 UPI AutoPay micro-plans or ₹29–₹49 single Date Plan passes."
        backHref="/home"
      >
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Grace Period / Failed Mandate Banner */}
          {isPastDue && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-[20px] border border-[#EE78A4] bg-[#EE78A4]/15 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9E2A45]" />
                <div>
                  <p className="text-sm font-bold text-[#1C2134]">
                    UPI AutoPay mandate failed · Grace period active
                  </p>
                  <p className="mt-0.5 text-xs text-[#505A78]">
                    Retry authorization before{" "}
                    {formatDisplayDate(subscription?.gracePeriodEndsAt ?? null)}{" "}
                    to keep your {activeTierConfig.name} perks active.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleOpenCheckout(currentTierId)}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[#1C2134] px-4 text-xs font-semibold text-white hover:bg-[#2A304A]"
              >
                <RefreshCw className="h-4 w-4 text-[#7DE8E8]" />
                <span>Retry UPI AutoPay</span>
              </button>
            </div>
          )}

          {bannerNotice && (
            <div className="rounded-[16px] border border-[#B8DDF0] bg-[#D6EEF8] px-4 py-3 text-xs font-semibold text-[#1C2134]">
              {bannerNotice}
            </div>
          )}

          {/* Manage Current Subscription Card */}
          <section className="rounded-[24px] border border-[#1C2134] bg-[#1C2134] p-5 text-white sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7DE8E8]">
                  CURRENT SUBSCRIPTION
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold">
                    {loading ? "Loading..." : activeTierConfig.name}
                  </h2>
                  <span className="rounded-full bg-[#2ED8C8] px-2.5 py-0.5 text-xs font-bold text-[#1C2134]">
                    {activeTierConfig.priceLabel}
                  </span>
                  {subscription?.status === "active" && (
                    <span className="rounded-full bg-[#2A304A] px-2.5 py-0.5 text-[11px] font-semibold text-[#7DE8E8]">
                      Active
                    </span>
                  )}
                  {isPastDue && (
                    <span className="rounded-full bg-[#EE78A4] px-2.5 py-0.5 text-[11px] font-bold text-[#1C2134]">
                      Grace Period
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[#E8EAFO]">
                  {isPaidActive || isPastDue
                    ? `Next billing date: ${formatDisplayDate(
                        subscription?.nextBillingDate ?? null
                      )} · UPI: ${subscription?.upiId ?? "AutoPay"}`
                    : "No active recurring charge. Upgrade anytime or buy a single Date Plan pass."}
                </p>
                <p className="mt-1 text-xs text-[#7DE8E8]">
                  Date Plan passes available: {subscription?.datePlanCredits ?? 0}
                </p>
              </div>

              {(isPaidActive || isPastDue) && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void handleOpenCheckout(
                        currentTierId === "plus" ? "premium" : "plus"
                      )
                    }
                    className="min-h-[48px] rounded-[12px] bg-[#2ED8C8] px-4 text-xs font-bold text-[#1C2134] hover:bg-[#7DE8E8]"
                  >
                    {currentTierId === "plus"
                      ? "Upgrade to Premium"
                      : "Switch to Plus"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelConfirmOpen(true)}
                    className="min-h-[48px] rounded-[12px] border border-[#2A304A] bg-[#22283F] px-4 text-xs font-semibold text-white hover:bg-[#2A304A]"
                  >
                    Cancel Plan
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Subscription Tiers */}
          <section className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6D80]">
              MONTHLY MICRO-PLANS
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {tiers.map((tier) => {
                const isCurrent = currentTierId === tier.id;
                const cardStyle =
                  tier.id === "premium"
                    ? "bg-[#D6EEF8] border-[#1C2134]"
                    : tier.id === "plus"
                      ? "bg-[#E8F4F8] border-[#1C2134]"
                      : "bg-white border-[#B8DDF0]";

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
                            Current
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
                      onClick={() => void handleOpenCheckout(tier.id)}
                      className={`mt-5 min-h-[48px] w-full rounded-[14px] px-4 text-xs font-bold transition-colors ${
                        isCurrent
                          ? "cursor-default border border-[#B8DDF0] bg-white text-[#505A78]"
                          : "bg-[#1C2134] text-white hover:bg-[#2A304A]"
                      }`}
                    >
                      {isCurrent
                        ? "Current Tier ✓"
                        : tier.id === "free"
                          ? "Downgrade to Free"
                          : `Select ${tier.name} (${tier.priceLabel})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Pay-Per-Plan Date Plan Purchases (₹29 & ₹49) */}
          <section className="space-y-3 rounded-[24px] border border-[#B8DDF0] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6D80]">
                  PAY-PER-PLAN DATE PASSES
                </p>
                <h2 className="text-lg font-semibold text-[#1C2134]">
                  Single Date Plan Purchases (₹29 – ₹49)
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
                    onClick={() => void handleOpenCheckout(pack.id)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[14px] bg-[#1C2134] px-4 text-xs font-bold text-white hover:bg-[#2A304A]"
                  >
                    <CreditCard className="h-3.5 w-3.5 text-[#7DE8E8]" />
                    <span>Buy ₹{pack.priceInr}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Billing History */}
          <section className="space-y-3 rounded-[24px] border border-[#B8DDF0] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[#4F39CE]" />
                <h2 className="text-base font-semibold text-[#1C2134]">
                  Billing History
                </h2>
              </div>
              <span className="text-xs font-medium text-[#6B6D80]">
                {history.length} {history.length === 1 ? "entry" : "entries"}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="rounded-[14px] border border-dashed border-[#B8DDF0] bg-[#FBFBFB] px-4 py-4 text-xs text-[#505A78]">
                No transactions yet. Select a plan or date pass above to test
                the Razorpay UPI AutoPay checkout flow.
              </p>
            ) : (
              <ul className="space-y-2">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E8F4F8] bg-[#FBFBFB] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1C2134]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[#505A78]">
                        {item.method} · {formatDisplayDate(item.createdAt)} ·{" "}
                        <span className="font-mono">{item.referenceId}</span>
                      </p>
                      {item.note && (
                        <p className="mt-0.5 text-[11px] text-[#9E2A45]">
                          {item.note}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1C2134]">
                        {item.amountInr > 0 ? `₹${item.amountInr}` : "—"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          item.status === "paid"
                            ? "bg-[#2ED8C8]/25 text-[#1C2134]"
                            : item.status === "failed"
                              ? "bg-[#EE78A4]/25 text-[#9E2A45]"
                              : "bg-[#E8F4F8] text-[#505A78]"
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

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[#6B6D80]">
            <ShieldCheck className="h-4 w-4 text-[#2ED8C8]" />
            <span>
              Simulated Razorpay UPI AutoPay flow (NEXT_PUBLIC_USE_MOCK=true).
            </span>
          </p>
        </div>

        {/* Razorpay-shaped Checkout Sheet */}
        {checkoutStage !== "idle" && checkoutSession && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Razorpay checkout"
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E1018]/60 p-4 backdrop-blur-sm sm:items-center"
          >
            <div className="w-full max-w-md rounded-[24px] border border-[#B8DDF0] bg-white p-6 shadow-2xl space-y-4">
              {checkoutStage === "sheet" && (
                <form
                  onSubmit={(e) => void handleAuthorizeCheckout(e)}
                  className="space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                        RAZORPAY UPI CHECKOUT
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-[#1C2134]">
                        {checkoutSession.title}
                      </h3>
                      <p className="text-xs text-[#505A78]">
                        Amount: ₹{checkoutSession.amountInr} ·{" "}
                        {checkoutSession.kind === "subscription"
                          ? "Monthly UPI AutoPay mandate"
                          : "One-time UPI payment"}
                      </p>
                    </div>
                    <Sparkles className="h-5 w-5 text-[#2ED8C8]" />
                  </div>

                  <div className="rounded-[14px] border border-[#E8F4F8] bg-[#FBFBFB] p-3 text-[11px] text-[#505A78]">
                    <p>
                      Session:{" "}
                      <span className="font-mono text-[#1C2134]">
                        {checkoutSession.orderId ??
                          checkoutSession.mandateTokenId}
                      </span>
                    </p>
                    <p className="mt-0.5">
                      Key ID:{" "}
                      <span className="font-mono text-[#1C2134]">
                        {checkoutSession.keyId}
                      </span>
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="billing-upi-id"
                      className="mb-1 block text-xs font-semibold text-[#1C2134]"
                    >
                      UPI ID / VPA
                    </label>
                    <input
                      id="billing-upi-id"
                      type="text"
                      required
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@okaxis"
                      className="date2-input-base"
                    />
                  </div>

                  <label className="flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-[12px] border border-[#B8DDF0] bg-[#E8F4F8]/50 px-3.5 py-2 text-xs font-semibold text-[#1C2134]">
                    <input
                      type="checkbox"
                      checked={simulateFailure}
                      onChange={(e) => setSimulateFailure(e.target.checked)}
                      className="h-4 w-4 accent-[#1C2134]"
                    />
                    <span>Simulate failed UPI mandate (test grace period)</span>
                  </label>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutStage("idle");
                        setCheckoutSession(null);
                      }}
                      className="v2-btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex min-h-[52px] flex-1 items-center justify-center rounded-[14px] bg-[#1C2134] px-4 text-sm font-semibold text-white hover:bg-[#2A304A]"
                    >
                      Authorize ₹{checkoutSession.amountInr}
                    </button>
                  </div>
                </form>
              )}

              {checkoutStage === "processing" && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Loader2 className="h-10 w-10 animate-spin text-[#4F39CE]" />
                  <h3 className="mt-4 text-lg font-bold text-[#1C2134]">
                    Authorizing with UPI app...
                  </h3>
                  <p className="mt-1 text-xs text-[#505A78]">
                    Verifying {upiId} with Razorpay gateway (simulated 2s check).
                  </p>
                </div>
              )}

              {checkoutStage === "success" && (
                <div className="space-y-4 py-2 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#2ED8C8]/25 text-[#1C2134]">
                    <Check className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#1C2134]">
                      Payment Confirmed
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#505A78]">
                      {checkoutMessage}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutStage("idle");
                      setCheckoutSession(null);
                    }}
                    className="min-h-[48px] w-full rounded-[14px] bg-[#1C2134] px-5 text-sm font-semibold text-white hover:bg-[#2A304A]"
                  >
                    Done
                  </button>
                </div>
              )}

              {checkoutStage === "failed" && (
                <div className="space-y-4 py-2 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EE78A4]/25 text-[#9E2A45]">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#1C2134]">
                      Authorization Failed
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#505A78]">
                      {checkoutMessage}
                    </p>
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutStage("idle");
                        setCheckoutSession(null);
                      }}
                      className="v2-btn-secondary flex-1"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSimulateFailure(false);
                        setCheckoutStage("sheet");
                      }}
                      className="min-h-[48px] flex-1 rounded-[14px] bg-[#1C2134] px-4 text-sm font-semibold text-white hover:bg-[#2A304A]"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Cancel Subscription Confirmation Modal */}
        {cancelConfirmOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cancel subscription confirmation"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1018]/60 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-[24px] border border-[#B8DDF0] bg-white p-6 shadow-2xl space-y-4">
              <div>
                <h3 className="text-lg font-bold text-[#1C2134]">
                  Cancel {activeTierConfig.name}?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#505A78]">
                  Your UPI AutoPay mandate will stop immediately and your
                  account will revert to the Free tier limits.
                </p>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => setCancelConfirmOpen(false)}
                  className="v2-btn-secondary flex-1"
                >
                  Keep Plan
                </button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={() => void handleCancelSubscription()}
                  className="min-h-[48px] flex-1 rounded-[14px] bg-[#EE78A4] px-4 text-sm font-semibold text-[#1C2134] hover:opacity-90 disabled:opacity-60"
                >
                  {cancelling ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </div>
            </div>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
