"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Check,
  CreditCard,
  Download,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

interface LedgerEntry {
  id: string;
  date: string;
  service: string;
  amount: number;
  method: string;
  status: "Paid" | "Escrow Hold";
}

interface BillingState {
  currentPlan: "Free" | "Basic" | "Pro";
  autoPayEnabled: boolean;
  ledger: LedgerEntry[];
}

const DEFAULT_BILLING_STATE: BillingState = {
  currentPlan: "Free",
  autoPayEnabled: true,
  ledger: [
    {
      id: "INV-DATE2-1042",
      date: "2026-11-20",
      service: "Profile Boost (24h)",
      amount: 49,
      method: "UPI • GPay",
      status: "Paid",
    },
  ],
};

interface BillingSubscriptionSectionProps {
  isDark?: boolean;
}

export function BillingSubscriptionSection({
  isDark = false,
}: BillingSubscriptionSectionProps) {
  const [billing, setBilling] = useState<BillingState>(() =>
    readDate2Storage<BillingState>(
      DATE2_STORAGE_KEYS.billing,
      DEFAULT_BILLING_STATE
    )
  );
  const [checkoutItem, setCheckoutItem] = useState<{
    name: string;
    amount: number;
    planUpdate?: "Free" | "Basic" | "Pro";
  } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<
    "UPI (GPay/PhonePe)" | "Credit / Debit Card" | "NetBanking"
  >("UPI (GPay/PhonePe)");
  const [lastInvoiceId, setLastInvoiceId] = useState<string | null>(null);

  const persistBilling = (next: BillingState) => {
    setBilling(next);
    writeDate2Storage(DATE2_STORAGE_KEYS.billing, next);
  };

  const handleConfirmPayment = () => {
    if (!checkoutItem) return;
    const invoiceId = `INV-DATE2-${Date.now().toString().slice(-5)}`;
    const next: BillingState = {
      currentPlan: checkoutItem.planUpdate ?? billing.currentPlan,
      autoPayEnabled: billing.autoPayEnabled,
      ledger: [
        {
          id: invoiceId,
          date: new Date().toISOString().slice(0, 10),
          service: checkoutItem.name,
          amount: checkoutItem.amount,
          method: paymentMethod,
          status: "Paid",
        },
        ...billing.ledger,
      ],
    };
    persistBilling(next);
    setLastInvoiceId(invoiceId);
    setCheckoutItem(null);
  };

  const handleDownloadInvoice = (entry: LedgerEntry) => {
    const content = `DaTe² Receipt\nInvoice ID: ${entry.id}\nDate: ${entry.date}\nService: ${entry.service}\nAmount: ₹${entry.amount}\nMethod: ${entry.method}\nStatus: ${entry.status}\n`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${entry.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 font-sans">
      {/* 7-Day Grace Period Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
          isDark
            ? "border-amber-400/35 bg-[var(--ink)] text-amber-200"
            : "border-amber-300 bg-amber-50 text-amber-900"
        }`}
      >
        <span className="inline-flex items-center gap-2 font-semibold">
          <AlertCircle className="h-4 w-4 text-[var(--warning)]" />
          <span>
            7-Day Grace Period Notice: You will be notified 7 days before any
            AutoPay renewal. Cancel anytime in 1 click.
          </span>
        </span>
        <span className="rounded-full bg-[var(--ink)] px-3 py-1 font-bold text-[var(--lime)]">
          Current Tier: {billing.currentPlan}
        </span>
      </div>

      {lastInvoiceId && (
        <div className="flex items-center justify-between rounded-2xl border border-[var(--blue)] bg-[var(--lime-soft)] px-4 py-3 text-xs font-bold text-[var(--ink)]">
          <span>
            Payment confirmed! Invoice Reference ID:{" "}
            <code className="font-mono">{lastInvoiceId}</code>
          </span>
          <button
            type="button"
            onClick={() => setLastInvoiceId(null)}
            className="underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Subscription Tiers */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            name: "Free" as const,
            price: "₹0",
            period: "forever",
            features: ["Verified Onboarding", "Daily Discovery Deck", "Safety Escrow Access"],
          },
          {
            name: "Basic" as const,
            price: "₹50",
            period: "/ week",
            amount: 50,
            features: ["Unlimited Likes & Undo", "Incognito Privacy Shield", "5 Super Likes / week"],
          },
          {
            name: "Pro" as const,
            price: "₹100",
            period: "/ month",
            amount: 100,
            features: ["Everything in Basic", "Unlimited AI Date Plans", "Priority Discovery Boost"],
          },
        ].map((tier) => {
          const isCurrent = billing.currentPlan === tier.name;
          return (
            <div
              key={tier.name}
              className={`flex flex-col justify-between rounded-3xl border p-5 ${
                isCurrent
                  ? "border-[var(--blue)] ring-2 ring-[var(--blue)]"
                  : isDark
                    ? "border-[var(--ink-hover)]"
                    : "border-[var(--line)]"
              } ${
                isDark ? "bg-[var(--ink)] text-white" : "bg-white text-[var(--ink)]"
              }`}
            >
              <div>
                <h2 className="text-base font-extrabold">{tier.name}</h2>
                <p className="mt-2">
                  <span className="text-2xl font-extrabold">{tier.price}</span>{" "}
                  <span className="text-xs opacity-70">{tier.period}</span>
                </p>
                <ul className="mt-4 space-y-2 text-xs">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[var(--blue)]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || !tier.amount}
                onClick={() =>
                  tier.amount &&
                  setCheckoutItem({
                    name: `${tier.name} Plan (${tier.period})`,
                    amount: tier.amount,
                    planUpdate: tier.name,
                  })
                }
                className={`mt-5 min-h-[42px] w-full rounded-xl px-4 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${
                  isCurrent
                    ? "bg-[var(--sage)] text-[var(--ink)]"
                    : "bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
                }`}
              >
                {isCurrent ? "Active Plan" : `Upgrade to ${tier.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Micro-Unlocks & AutoPay Mandate */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div
          className={`flex items-center justify-between rounded-2xl border p-4 ${
            isDark
              ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white"
              : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]"
          }`}
        >
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Sparkles className="h-4 w-4 text-[var(--blue)]" />
              <span>Date Plan Unlock</span>
            </p>
            <p className="text-xs opacity-75">
              Unlock premium venue vouchers &amp; AI itineraries
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setCheckoutItem({ name: "Date Plan Unlock", amount: 29 })
            }
            className="rounded-xl bg-[var(--lime)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
          >
            ₹29 Unlock
          </button>
        </div>

        <div
          className={`flex items-center justify-between rounded-2xl border p-4 ${
            isDark
              ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white"
              : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]"
          }`}
        >
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <Zap className="h-4 w-4 text-[var(--blue)]" />
              <span>Profile Boost (24h)</span>
            </p>
            <p className="text-xs opacity-75">
              Appear at the top of nearby discovery queues
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setCheckoutItem({ name: "Profile Boost (24h)", amount: 49 })
            }
            className="rounded-xl bg-[var(--ink)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--ink-hover)]"
          >
            ₹49 Boost
          </button>
        </div>
      </div>

      {/* AutoPay Mandate & Billing Ledger */}
      <div
        className={`rounded-3xl border p-5 ${
          isDark
            ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white"
            : "border-[var(--line)] bg-white text-[var(--ink)]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div>
            <h3 className="text-sm font-bold">AutoPay Mandate &amp; Billing Ledger</h3>
            <p className="text-xs opacity-70">
              Manage your UPI/Card mandate and download transaction receipts.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              persistBilling({
                ...billing,
                autoPayEnabled: !billing.autoPayEnabled,
              })
            }
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              billing.autoPayEnabled
                ? "bg-[var(--lime-soft)] text-[var(--ink)]"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            AutoPay: {billing.autoPayEnabled ? "Active (Tap to Cancel)" : "Paused"}
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--line)] opacity-70">
                <th className="py-2 pr-3">Invoice</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Service</th>
                <th className="py-2 pr-3">Method</th>
                <th className="py-2 pr-3">Amount</th>
                <th className="py-2 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {billing.ledger.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-3 font-mono font-semibold">{row.id}</td>
                  <td className="py-2.5 pr-3">{row.date}</td>
                  <td className="py-2.5 pr-3 font-semibold">{row.service}</td>
                  <td className="py-2.5 pr-3">{row.method}</td>
                  <td className="py-2.5 pr-3 font-bold">₹{row.amount}</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDownloadInvoice(row)}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--blue)] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Checkout Modal */}
      {checkoutItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Checkout"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm"
        >
          <div
            className={`w-full max-w-sm space-y-4 rounded-3xl border p-6 shadow-2xl ${
              isDark
                ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white"
                : "border-[var(--line)] bg-white text-[var(--ink)]"
            }`}
          >
            <h3 className="flex items-center gap-2 text-base font-extrabold">
              <CreditCard className="h-4 w-4 text-[var(--blue)]" />
              <span>Checkout • {checkoutItem.name}</span>
            </h3>
            <p className="text-2xl font-extrabold">₹{checkoutItem.amount}</p>
            <div className="space-y-2">
              {(
                [
                  "UPI (GPay/PhonePe)",
                  "Credit / Debit Card",
                  "NetBanking",
                ] as const
              ).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    paymentMethod === m
                      ? "border-[var(--blue)] bg-[var(--lime-soft)] text-[var(--ink)]"
                      : isDark
                        ? "border-[var(--ink-hover)] bg-[var(--ink-hover)]"
                        : "border-[var(--line)]"
                  }`}
                >
                  <span>{m}</span>
                  {paymentMethod === m && <Check className="h-4 w-4 text-[var(--blue)]" />}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCheckoutItem(null)}
                className="flex-1 rounded-xl border border-[var(--line)] py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPayment}
                className="flex-1 rounded-xl bg-[var(--ink)] py-2.5 text-xs font-bold text-white hover:bg-[var(--ink-hover)]"
              >
                Pay ₹{checkoutItem.amount}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
