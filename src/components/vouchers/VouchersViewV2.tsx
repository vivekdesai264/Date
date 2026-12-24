"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  QrCode,
  Ticket,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  ensureVoucherForConfirmedPlanV2,
  markVoucherRedeemedDemoV2,
  readDatePlansV2,
  readVouchersV2,
  type DateVoucherV2,
} from "@/lib/v2/date2V2State";

export function VouchersViewV2() {
  const searchParams = useSearchParams();
  const focusPlanId = searchParams.get("planId");

  const [vouchers, setVouchers] = useState<DateVoucherV2[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    // Sync any accepted plans seamlessly once without creating duplicates
    const plans = Object.values(readDatePlansV2());
    for (const plan of plans) {
      if (plan.status === "accepted") {
        ensureVoucherForConfirmedPlanV2(plan);
      }
    }
    setVouchers(readVouchersV2());
  }, []);

  const handleCopyCode = (voucher: DateVoucherV2) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(voucher.code);
      setCopiedId(voucher.id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="vouchers"
        topBarTitle="Vouchers"
        eyebrow="PARTNER PASSES · DEMO"
        title="Partner Date Vouchers"
        subtitle="Confirm a Date Plan from Chat to unlock a 10% Demo partner venue pass."
      >
        <div className="space-y-5">
          <div className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
              DEMO PASS · NOT REDEEMABLE FOR REAL DISCOUNTS
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
              Each confirmed Date Plan creates one unique 10% Demo voucher on this device. Real venue validation requires the partner portal API.
            </p>
          </div>

          {vouchers.length === 0 ? (
            <div className="mx-auto max-w-lg space-y-4 rounded-[22px] border border-dashed border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-[var(--d2-blue)]">
                <Ticket className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  No Demo vouchers yet
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                  Open any chat, tap Tools → Date Planner, and accept a plan to unlock your 10% Demo partner voucher.
                </p>
              </div>
              <Link href="/chats" className="v2-btn-primary">
                Go to Chats
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {vouchers.map((voucher) => {
                const isFocused = focusPlanId === voucher.planId;
                return (
                  <article
                    key={voucher.id}
                    className={`overflow-hidden rounded-[22px] border bg-[var(--d2-card)] ${
                      isFocused
                        ? "border-[var(--d2-ink)] ring-2 ring-[var(--d2-lime)]"
                        : "border-[var(--d2-hairline)]"
                    }`}
                  >
                    <div
                      className={`px-5 py-4 ${
                        voucher.isRedeemed
                          ? "bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                          : "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.08em] opacity-80">
                            OFFICIAL PARTNER PASS · DEMO (NOT REDEEMABLE)
                          </p>
                          <h2 className="mt-1 text-lg font-bold">
                            {voucher.discountPercent}% Instant Bill Discount
                          </h2>
                        </div>
                        <span className="rounded-full bg-[var(--d2-card)] px-2.5 py-1 text-[10px] font-bold text-[var(--d2-ink)]">
                          {voucher.isRedeemed ? "Used (Demo)" : "Active (Demo)"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4 p-5">
                      <div className="flex items-center gap-4 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-card)] text-[var(--d2-ink)]">
                          <QrCode className="h-10 w-10" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[var(--d2-muted)]">
                            VOUCHER CODE
                          </p>
                          <p className="mt-0.5 truncate font-mono text-sm font-bold text-[var(--d2-ink)]">
                            {voucher.code}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                            {voucher.planTitle} · With {voucher.partnerName}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1 text-xs text-[var(--d2-muted)]">
                        <p>
                          <strong className="text-[var(--d2-ink)]">
                            Area:
                          </strong>{" "}
                          {voucher.neighborhood}
                        </p>
                        <p>
                          <strong className="text-[var(--d2-ink)]">
                            Schedule:
                          </strong>{" "}
                          {voucher.dateTimeLabel}
                        </p>
                        <p>
                          <strong className="text-[var(--d2-ink)]">
                            Estimated Demo Savings:
                          </strong>{" "}
                          ~₹{voucher.estimatedSavingsInr}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(voucher)}
                          className="v2-btn-secondary flex-1 text-xs"
                        >
                          {copiedId === voucher.id ? (
                            <Check className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedId === voucher.id ? "Copied" : "Copy code"}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={voucher.isRedeemed}
                          onClick={() =>
                            setVouchers(markVoucherRedeemedDemoV2(voucher.id))
                          }
                          className="v2-btn-primary flex-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {voucher.isRedeemed
                              ? "Demo Redeemed"
                              : "Demo Redeem"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
