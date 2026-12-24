"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  QrCode,
  Sparkles,
  Ticket,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { readDatePlansV2 } from "@/lib/v2/date2V2State";
import {
  ensureVoucherForDatePlan,
  readPartnerVouchersV2,
  redeemDemoVoucherV2,
  type PartnerVoucherV2,
} from "@/services/vouchers/voucherService";

export function VouchersViewV2() {
  const searchParams = useSearchParams();
  const requestedPlanId = searchParams.get("planId");

  const [vouchers, setVouchers] = useState<PartnerVoucherV2[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const allPlans = Object.values(readDatePlansV2());
    for (const p of allPlans) {
      if (p.status === "accepted" || (requestedPlanId && p.id === requestedPlanId)) {
        ensureVoucherForDatePlan(p);
      }
    }
    setVouchers(readPartnerVouchersV2());
  }, [requestedPlanId]);

  const handleRedeem = (v: PartnerVoucherV2) => {
    const next = redeemDemoVoucherV2(v.id);
    setVouchers(next);
    setNotice(
      `Demo voucher ${v.code} marked redeemed (₹${v.estimatedSavingsInr} simulated 10% savings — not valid for real tender).`
    );
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="chats"
        topBarTitle="Vouchers"
        eyebrow="PARTNER PERKS · DEMO"
        title="Digital partner vouchers"
        subtitle="10% instant partner discounts generated for confirmed date plans."
        backHref="/date-planner"
      >
        <div className="mx-auto max-w-2xl space-y-5">
          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
            >
              {notice}
            </div>
          )}

          <div className="rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 text-xs text-[var(--d2-muted)]">
            <span className="font-bold text-[var(--d2-ink)]">
              Demo, not redeemable:{" "}
            </span>
            Vouchers below are local demo previews generated from your confirmed
            date itineraries. No live venue billing or cryptographic validation is
            connected.
          </div>

          {vouchers.length === 0 ? (
            <div className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
                <Ticket className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                  No partner vouchers yet
                </h2>
                <p className="mt-1 text-xs text-[var(--d2-muted)]">
                  Confirm a date itinerary in Date Planner or Chats to generate a
                  10% partner voucher.
                </p>
              </div>
              <Link href="/chats" className="v2-btn-primary inline-flex">
                Go to Chats
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {vouchers.map((v) => (
                <article
                  key={v.id}
                  className="overflow-hidden rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--d2-pale-lime)] px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="h-5 w-5 text-[var(--d2-blue)]" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                          OFFICIAL PARTNER PASS · DEMO
                        </p>
                        <h3 className="text-base font-bold text-[var(--d2-pale-lime-ink)]">
                          10% Instant Discount · {v.planTitle}
                        </h3>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        v.redeemed
                          ? "bg-[var(--d2-card)] text-[var(--d2-ink)]"
                          : "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                      }`}
                    >
                      {v.redeemed ? "Redeemed (Demo)" : "Demo · Not redeemable"}
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-5 p-6 sm:flex-row sm:items-start">
                    <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3 text-center">
                      {v.redeemed ? (
                        <>
                          <CheckCircle2 className="h-12 w-12 text-[var(--d2-blue)]" />
                          <span className="mt-1 text-xs font-bold text-[var(--d2-ink)]">
                            REDEEMED
                          </span>
                        </>
                      ) : (
                        <QrCode className="h-24 w-24 text-[var(--d2-ink)]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-left">
                      <p className="text-xs text-[var(--d2-muted)]">
                        Date with <strong>{v.partnerName}</strong> ·{" "}
                        {v.neighborhood}
                      </p>
                      <div className="inline-block rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-2 font-mono text-sm font-bold tracking-[0.12em] text-[var(--d2-pale-lime-ink)]">
                        {v.code}
                      </div>
                      <p className="text-xs text-[var(--d2-muted)]">
                        Venues: {v.venues.join(" · ")}
                      </p>
                      {!v.redeemed && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => handleRedeem(v)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-lime)] px-5 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                          >
                            <Ticket className="h-4 w-4" />
                            <span>
                              Redeem 10% Demo Voucher (Save ₹
                              {v.estimatedSavingsInr})
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
