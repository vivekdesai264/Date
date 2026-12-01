"use client";

import React, { useEffect, useState } from "react";
import { Check, CreditCard, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

export type SubscriptionPlanId = "free" | "micro_50" | "pro_100";

interface SubscriptionState {
  activePlan: SubscriptionPlanId;
  upiAutoPay: boolean;
  purchasedAddons: { id: string; title: string; price: number; at: string }[];
}

const DEFAULT_SUBSCRIPTION_STATE: SubscriptionState = {
  activePlan: "free",
  upiAutoPay: true,
  purchasedAddons: [],
};

const MICRO_TIERS: {
  id: SubscriptionPlanId;
  name: string;
  priceLabel: string;
  cadence: string;
  badge?: string;
  perks: string[];
  accentBg: string;
}[] = [
  {
    id: "free",
    name: "DaTe² Free",
    priceLabel: "₹0",
    cadence: "Always free",
    perks: [
      "Verified discovery & mutual matches",
      "Standard chats, Vanish Mode & mini-games",
      "Community feed & active story rail",
    ],
    accentBg: "bg-white border-[#B8DDF0]",
  },
  {
    id: "micro_50",
    name: "Starter Plus",
    priceLabel: "₹50",
    cadence: "/ month · UPI AutoPay",
    badge: "Popular",
    perks: [
      "See everyone who liked your profile",
      "Unlimited AI Date Planner itineraries",
      "5 priority First Move icebreakers / week",
    ],
    accentBg: "bg-[#E8F4F8] border-[#1C2134]",
  },
  {
    id: "pro_100",
    name: "DaTe² Pro",
    priceLabel: "₹100",
    cadence: "/ month · UPI AutoPay",
    badge: "Best Value",
    perks: [
      "Everything in Starter Plus",
      "Incognito Shield + unlimited Undo Pass",
      "2x weekly Spotlight Boosts + custom chat themes",
    ],
    accentBg: "bg-[#D6EEF8] border-[#1C2134]",
  },
];

const PAY_PER_PLAN_ADDONS = [
  {
    id: "addon_29",
    title: "Single Date Plan Pass",
    subtitle: "Unlock curated multi-stop AI itinerary & venue perks",
    price: 29,
  },
  {
    id: "addon_39",
    title: "5 Priority Super-Likes",
    subtitle: "Stand out at the top of a match’s Likes queue",
    price: 39,
  },
  {
    id: "addon_49",
    title: "24h Spotlight Boost",
    subtitle: "3x profile visibility in your neighborhood for 24 hours",
    price: 49,
  },
] as const;

export function PlansViewV2() {
  const [state, setState] = useState<SubscriptionState>(
    DEFAULT_SUBSCRIPTION_STATE
  );
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setState(
      readDate2Storage<SubscriptionState>(
        DATE2_STORAGE_KEYS.billing,
        DEFAULT_SUBSCRIPTION_STATE
      )
    );
  }, []);

  const persist = (next: SubscriptionState) => {
    setState(next);
    writeDate2Storage(DATE2_STORAGE_KEYS.billing, next);
  };

  const handleSelectTier = (tierId: SubscriptionPlanId, name: string) => {
    const next: SubscriptionState = {
      ...state,
      activePlan: tierId,
    };
    persist(next);
    setNotice(
      tierId === "free"
        ? "Switched to DaTe² Free."
        : `${name} activated in demo mode${
            state.upiAutoPay ? " with UPI AutoPay" : ""
          }.`
    );
  };

  const handleBuyAddon = (addon: (typeof PAY_PER_PLAN_ADDONS)[number]) => {
    const next: SubscriptionState = {
      ...state,
      purchasedAddons: [
        {
          id: `${addon.id}-${Date.now()}`,
          title: addon.title,
          price: addon.price,
          at: new Date().toISOString(),
        },
        ...state.purchasedAddons.slice(0, 5),
      ],
    };
    persist(next);
    setNotice(`Purchased ${addon.title} (₹${addon.price}) in demo mode.`);
  };

  const activeTierObj =
    MICRO_TIERS.find((t) => t.id === state.activePlan) ?? MICRO_TIERS[0];

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        eyebrow="SUBSCRIPTION PLANS"
        title="Flexible micro-plans."
        subtitle="Simple ₹50 & ₹100 UPI AutoPay tiers or ₹29–₹49 pay-per-plan boosts."
        backHref="/profile"
      >
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Active Plan Summary */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#1C2134] bg-[#1C2134] p-6 text-white">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7DE8E8]">
                ACTIVE PLAN
              </p>
              <div className="mt-1 flex items-center gap-2.5">
                <h2 className="text-xl font-bold">{activeTierObj.name}</h2>
                <span className="rounded-full bg-[#2ED8C8] px-2.5 py-0.5 text-xs font-bold text-[#1C2134]">
                  {activeTierObj.priceLabel}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#E8EAFO]">
                {state.upiAutoPay
                  ? "UPI AutoPay enabled · Cancel anytime"
                  : "One-time manual renewal"}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={state.upiAutoPay}
              onClick={() =>
                persist({ ...state, upiAutoPay: !state.upiAutoPay })
              }
              className={`min-h-[48px] rounded-[14px] px-4 text-xs font-semibold transition-colors ${
                state.upiAutoPay
                  ? "bg-[#2ED8C8] text-[#1C2134]"
                  : "border border-[#2A304A] bg-[#22283F] text-white"
              }`}
            >
              {state.upiAutoPay ? "UPI AutoPay: On" : "UPI AutoPay: Off"}
            </button>
          </section>

          {notice && (
            <div className="rounded-[16px] border border-[#B8DDF0] bg-[#D6EEF8] px-4 py-3 text-xs font-semibold text-[#1C2134]">
              {notice}
            </div>
          )}

          {/* Micro-Subscription Tiers */}
          <section className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6D80]">
              MICRO-SUBSCRIPTION TIERS
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {MICRO_TIERS.map((tier) => {
                const isCurrent = state.activePlan === tier.id;
                return (
                  <div
                    key={tier.id}
                    className={`flex flex-col justify-between rounded-[24px] border p-5 transition-all ${tier.accentBg}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[#1C2134]">
                          {tier.name}
                        </h3>
                        {tier.badge && (
                          <span className="rounded-full bg-[#1C2134] px-2.5 py-0.5 text-[10px] font-bold text-white">
                            {tier.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-2xl font-extrabold text-[#1C2134]">
                        {tier.priceLabel}
                        <span className="ml-1 text-xs font-medium text-[#505A78]">
                          {tier.cadence}
                        </span>
                      </p>

                      <ul className="mt-4 space-y-2 text-xs text-[#505A78]">
                        {tier.perks.map((perk) => (
                          <li key={perk} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2ED8C8]" />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => handleSelectTier(tier.id, tier.name)}
                      className={`mt-5 min-h-[48px] w-full rounded-[14px] px-4 text-xs font-bold transition-colors ${
                        isCurrent
                          ? "border border-[#B8DDF0] bg-white text-[#505A78] cursor-default"
                          : "bg-[#1C2134] text-white hover:bg-[#2A304A]"
                      }`}
                    >
                      {isCurrent ? "Current Plan ✓" : `Choose ${tier.priceLabel}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Pay-Per-Plan Add-Ons (₹29–₹49) */}
          <section className="space-y-3 rounded-[24px] border border-[#B8DDF0] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B6D80]">
                  PAY-PER-PLAN OPTIONS
                </p>
                <h2 className="text-lg font-semibold text-[#1C2134]">
                  Instant ₹29–₹49 Boosts
                </h2>
              </div>
              <Zap className="h-5 w-5 text-[#F8A46A]" />
            </div>

            <div className="space-y-2.5">
              {PAY_PER_PLAN_ADDONS.map((addon) => (
                <div
                  key={addon.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E8F4F8] bg-[#FBFBFB] p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C2134]">
                      {addon.title}
                    </p>
                    <p className="text-xs text-[#505A78]">{addon.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBuyAddon(addon)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[14px] bg-[#1C2134] px-4 text-xs font-bold text-white hover:bg-[#2A304A]"
                  >
                    <CreditCard className="h-3.5 w-3.5 text-[#7DE8E8]" />
                    <span>Unlock ₹{addon.price}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Demo Purchases */}
          {state.purchasedAddons.length > 0 && (
            <section className="rounded-[20px] border border-[#B8DDF0] bg-[#F6F6F3] p-5 space-y-2.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                <Sparkles className="h-3.5 w-3.5 text-[#2ED8C8]" />
                <span>Recent Pass Activity</span>
              </p>
              <ul className="space-y-1.5 text-xs text-[#1C2134]">
                {state.purchasedAddons.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-[12px] bg-white px-3.5 py-2.5"
                  >
                    <span className="font-semibold">{item.title}</span>
                    <span className="text-[#505A78]">
                      ₹{item.price} · Paid (Demo)
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[#6B6D80]">
            <ShieldCheck className="h-4 w-4 text-[#2ED8C8]" />
            <span>Mock demo mode: payments are simulated locally in your browser.</span>
          </p>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
