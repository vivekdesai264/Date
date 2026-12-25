"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarHeart, Clock, MapPin, Ticket } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  readDatePlansV2,
  type DatePlanRecordV2,
} from "@/lib/v2/date2V2State";
import { ensureVoucherForDatePlan } from "@/services/vouchers/voucherService";

export function DatePlanDetailViewV2() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedConvId = searchParams.get("convId");
  const requestedPlanId = searchParams.get("planId");

  const [plans, setPlans] = useState<DatePlanRecordV2[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<DatePlanRecordV2 | null>(
    null
  );

  useEffect(() => {
    const all = Object.values(readDatePlansV2()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    setPlans(all);
    const matched =
      (requestedPlanId && all.find((p) => p.id === requestedPlanId)) ||
      (requestedConvId && all.find((p) => p.conversationId === requestedConvId)) ||
      all[0] ||
      null;
    setSelectedPlan(matched);
  }, [requestedConvId, requestedPlanId]);

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="chats"
        topBarTitle="Itinerary details"
        eyebrow="DATE PLANNER"
        title={selectedPlan ? selectedPlan.title : "Itinerary details"}
        subtitle={
          selectedPlan
            ? `${selectedPlan.dateTimeLabel} · ${selectedPlan.neighborhood}`
            : "Review stops, budget breakdown, and partner actions."
        }
        backHref={
          selectedPlan
            ? `/date-planner?convId=${encodeURIComponent(selectedPlan.conversationId)}`
            : "/date-planner"
        }
      >
        {!selectedPlan ? (
          <div className="mx-auto max-w-lg space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
              <CalendarHeart className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                No saved itinerary yet
              </h2>
              <p className="mt-1 text-xs text-[var(--d2-muted)]">
                Generate a date plan with a match first to view full stop-by-stop
                itinerary details.
              </p>
            </div>
            <Link href="/date-planner" className="v2-btn-primary inline-flex">
              Open Date Planner
            </Link>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl space-y-5">
            {plans.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPlan(p)}
                    className={`min-h-[38px] rounded-full px-3.5 text-xs font-semibold ${
                      selectedPlan.id === p.id
                        ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                        : "border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)]"
                    }`}
                  >
                    {p.partnerName}: {p.title}
                  </button>
                ))}
              </div>
            )}

            <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[var(--d2-lime)] px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--d2-ink-on-lime)]">
                  {selectedPlan.status.replace(/_/g, " ")}
                </span>
                <span className="text-xs font-semibold text-[var(--d2-pale-lime-ink)]">
                  With {selectedPlan.partnerName} · {selectedPlan.vibe}
                </span>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--d2-pale-lime-ink)]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                  <span>{selectedPlan.dateTimeLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                  <span>{selectedPlan.neighborhood}</span>
                </span>
              </div>

              {selectedPlan.dietaryTags && selectedPlan.dietaryTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedPlan.dietaryTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[var(--d2-card)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--d2-ink)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                Itinerary Stops ({selectedPlan.stops.length})
              </h2>
              {selectedPlan.stops.map((stop) => (
                <div
                  key={stop.id}
                  className="flex items-start justify-between gap-4 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[var(--d2-ink)]">
                      {stop.time} · {stop.title}
                    </p>
                    <p className="text-xs text-[var(--d2-muted)]">
                      {stop.subtitle}
                    </p>
                    <p className="text-xs font-semibold tabular-nums text-[var(--d2-blue)]">
                      Estimated ₹{stop.estimatedPerPerson} per person
                    </p>
                  </div>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-xs font-bold text-[var(--d2-ink)]">
                    {stop.order}
                  </span>
                </div>
              ))}
            </section>

            <div className="rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 text-xs">
              <div className="flex items-center justify-between font-bold text-[var(--d2-ink)]">
                <span>Estimated Total Per Person</span>
                <span className="text-sm tabular-nums">
                  ₹{selectedPlan.estimatedTotalEach}
                </span>
              </div>
              <p className="mt-1 text-[var(--d2-muted)]">
                Budget range: {selectedPlan.budgetLabel}. Confirm venue hours
                before heading out.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/date-planner?convId=${encodeURIComponent(
                      selectedPlan.conversationId
                    )}&mode=refine`
                  )
                }
                className="v2-btn-secondary w-full"
              >
                Refine itinerary
              </button>
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/date-planner?convId=${encodeURIComponent(
                      selectedPlan.conversationId
                    )}&mode=rain-check`
                  )
                }
                className="v2-btn-secondary w-full"
              >
                Request rain check
              </button>
            </div>

            {selectedPlan.status === "accepted" && (
              <button
                type="button"
                onClick={() => {
                  const voucher = ensureVoucherForDatePlan(selectedPlan);
                  router.push(
                    `/vouchers?planId=${encodeURIComponent(voucher.planId)}`
                  );
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
              >
                <Ticket className="h-4 w-4" />
                <span>View 10% Demo Partner Voucher</span>
              </button>
            )}
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
