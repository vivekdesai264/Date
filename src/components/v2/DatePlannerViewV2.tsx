"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronRight, CreditCard } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
<<<<<<< HEAD
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import { getEffectiveLimits } from "@/config/plans";
=======
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import { getTierLimits } from "@/config/plans";
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
import {
  readDatePlansV2,
  writeDatePlanV2,
  type DatePlanRecordV2,
} from "@/lib/v2/date2V2State";
import { consumeDatePlanCredit } from "@/services/billing";
import { chatService, type ChatConversation } from "@/services/chat/chatService";

type PlannerStep = "builder" | "preview" | "refine" | "confirmed" | "rain-check";

const NEIGHBORHOODS = [
  "Indiranagar, Bengaluru",
  "Koramangala, Bengaluru",
  "Church Street, Bengaluru",
  "Bandra West, Mumbai",
] as const;

const BUDGETS = [
  { label: "₹500–₹1,200", total: 900, first: 400 },
  { label: "₹1,200–₹2,800", total: 2000, first: 850 },
  { label: "₹2,800–₹5,000", total: 3800, first: 1600 },
] as const;

const DIETARY_TAGS = [
  "Vegetarian",
  "Vegan",
  "Gluten-Free",
  "Halal",
  "No preference",
] as const;

const TIMES = [
  "Saturday · 5:30 PM",
  "Sunday · 4:00 PM",
  "Friday · 7:00 PM",
] as const;

const QUICK_REFINEMENTS = [
  "Lower budget",
  "Earlier start",
  "Less travel",
] as const;

export function DatePlannerViewV2() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedConvId = searchParams.get("convId") ?? "conv-maya";
  const initialMode = (searchParams.get("mode") as PlannerStep) ?? "builder";

  const [step, setStep] = useState<PlannerStep>(initialMode);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState(requestedConvId);

  const [neighborhood, setNeighborhood] = useState<string>(NEIGHBORHOODS[0]);
  const [budgetIdx, setBudgetIdx] = useState(1);
  const [vibe, setVibe] = useState<"Cozy" | "Outdoors" | "Lively">("Cozy");
  const [dietaryTags, setDietaryTags] = useState<string[]>(["Vegetarian"]);
  const [dateTimeLabel, setDateTimeLabel] = useState<string>(TIMES[0]);

  const [activeDropdown, setActiveDropdown] = useState<
    "neighborhood" | "budget" | "datetime" | null
  >(null);

  const [refineTags, setRefineTags] = useState<string[]>(["Lower budget"]);
  const [refineNote, setRefineNote] = useState(
    "Keep the café and swap the music stop for something quieter."
  );

  const [rainCheckTime, setRainCheckTime] = useState("Sunday · 4:00 PM");
  const [rainCheckNote, setRainCheckNote] = useState("");

  const [plan, setPlan] = useState<DatePlanRecordV2 | null>(null);
<<<<<<< HEAD
  const { tierId, datePlanCredits } = useBillingSync();
=======
  const { tierId, datePlanCredits: syncedCredits, summaryLabel } =
    useBillingStatus();
  const [creditsUsedOverride, setCreditsUsedOverride] = useState<number | null>(
    null
  );
  const datePlanCredits = creditsUsedOverride ?? syncedCredits;
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
  const [existingPlanCount, setExistingPlanCount] = useState(0);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    chatService
      .getConversations(controller.signal)
      .then((res) => {
        const list = res.conversations ?? [];
        setConversations(list);
        if (list.some((c) => c.id === requestedConvId)) {
          setSelectedConvId(requestedConvId);
        } else if (list[0]) {
          setSelectedConvId(list[0].id);
        }
      })
      .catch(() => {});

    const allPlans = readDatePlansV2();
    setExistingPlanCount(Object.keys(allPlans).length);
    const saved = allPlans[requestedConvId];
    if (saved) {
      setPlan(saved);
      setNeighborhood(saved.neighborhood);
      setVibe(saved.vibe);
      setDateTimeLabel(saved.dateTimeLabel);
    }

    return () => controller.abort();
  }, [requestedConvId]);

  useEffect(() => {
    if (initialMode) {
      setStep(initialMode);
    }
  }, [initialMode]);

  const partnerName =
    conversations.find((c) => c.id === selectedConvId)?.participant.name ??
    "Maya";

  const buildGeneratedPlan = (opts?: {
    quieter?: boolean;
    lowerBudget?: boolean;
    earlier?: boolean;
  }): DatePlanRecordV2 => {
    const chosenBudget = opts?.lowerBudget
      ? BUDGETS[0]
      : BUDGETS[budgetIdx] ?? BUDGETS[1];
    const shortArea = neighborhood.split(",")[0] ?? neighborhood;
    const isOutdoors = vibe === "Outdoors";
    const isLively = vibe === "Lively" && !opts?.quieter;

    const firstTime = opts?.earlier ? "4:00 PM" : dateTimeLabel.split("·")[1]?.trim() || "5:30 PM";
    const secondTime = opts?.earlier ? "5:30 PM" : "7:00 PM";

    const title = opts?.quieter
      ? "Coffee & quiet bookstore"
      : isOutdoors
        ? "Park walk, then filter coffee"
        : isLively
          ? "Tapas & live acoustic set"
          : "Coffee, then a gig";

    const secondTitle = opts?.quieter
      ? "Bookstore browse"
      : isOutdoors
        ? "Tree-lined stroll"
        : "Live music";

    const secondSub = opts?.quieter
      ? "Quiet indie bookstore & art zines nearby."
      : isOutdoors
        ? "Slow sunset walk before dinner."
        : "Look for a small acoustic gig nearby.";

    const newPlan: DatePlanRecordV2 = {
      id: `plan-${Date.now()}`,
      conversationId: selectedConvId,
      partnerName,
      title,
      neighborhood,
      budgetLabel: chosenBudget.label,
      vibe,
      dietaryTags,
      dateTimeLabel: opts?.earlier ? `Saturday · ${firstTime}` : dateTimeLabel,
      estimatedTotalEach: chosenBudget.total,
      stops: [
        {
          id: "stop-1",
          order: 1,
          time: firstTime,
          title: "Coffee",
          subtitle: `Quiet café in ${shortArea} · Estimated ₹${chosenBudget.first} per person`,
          estimatedPerPerson: chosenBudget.first,
          votes: ["you"],
        },
        {
          id: "stop-2",
          order: 2,
          time: secondTime,
          title: secondTitle,
          subtitle: secondSub,
          estimatedPerPerson: chosenBudget.total - chosenBudget.first,
          votes: [],
        },
      ],
      status: "draft",
      updatedAt: new Date().toISOString(),
    };
    return newPlan;
  };

  const handleGeneratePlan = () => {
<<<<<<< HEAD
    const weeklyLimit = getEffectiveLimits(tierId).weeklyAiDatePlans;
    if (weeklyLimit !== -1 && existingPlanCount >= weeklyLimit) {
      if (datePlanCredits > 0) {
        consumeDatePlanCredit();
      } else {
        setQuotaError(
          `Weekly limit of ${weeklyLimit} AI Date Plan reached. Select Plus (₹50/mo) or add a ₹29/₹49 Single Date Plan pass via Subscription & Billing.`
=======
    const weeklyLimit = getTierLimits(tierId).weeklyAiDatePlans;
    if (weeklyLimit !== -1 && existingPlanCount >= weeklyLimit) {
      if (datePlanCredits > 0) {
        const updatedSub = consumeDatePlanCredit();
        setCreditsUsedOverride(updatedSub.datePlanCredits);
      } else {
        setQuotaError(
          "AI Date Planner unlocks with Plus (₹50/mo), Premium (₹100/mo), or a ₹29/₹49 Single Date Plan pass."
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
        );
        return;
      }
    }
    setQuotaError(null);
    const generated = buildGeneratedPlan();
    setPlan(generated);
    writeDatePlanV2(generated);
    setExistingPlanCount((c) => c + 1);
    setStep("preview");
  };

  const handleGenerateRevised = () => {
    const quieter =
      refineNote.toLowerCase().includes("quiet") ||
      refineNote.toLowerCase().includes("book");
    const lowerBudget = refineTags.includes("Lower budget");
    const earlier = refineTags.includes("Earlier start");
    const revised = buildGeneratedPlan({ quieter, lowerBudget, earlier });
    setPlan(revised);
    writeDatePlanV2(revised);
    setStep("preview");
  };

  const dispatchChatUpdate = async (
    payload: Parameters<
      ReturnType<typeof chatService.connectStream>["sendMessage"]
    >[0]
  ) => {
    const conn = chatService.connectStream({
      onStatusChange: () => {},
      onEvent: () => {},
    });
    conn.sendMessage(payload);
    await new Promise((resolve) => setTimeout(resolve, 60));
    conn.close();
  };

  const handleShareWithPartner = async () => {
    const targetPlan = plan ?? buildGeneratedPlan();
    const awaitingPlan: DatePlanRecordV2 = {
      ...targetPlan,
      status: "awaiting_partner",
      updatedAt: new Date().toISOString(),
    };
    writeDatePlanV2(awaitingPlan);

    await dispatchChatUpdate({
      conversationId: selectedConvId,
      clientMessageId: `cli-plan-${Date.now()}`,
      content: `Shared a date plan: ${awaitingPlan.title} (${awaitingPlan.dateTimeLabel} · Estimated ₹${awaitingPlan.estimatedTotalEach} each)`,
      type: "date_plan",
      datePlan: {
        planTitle: awaitingPlan.title,
        vibe: awaitingPlan.vibe,
        location: awaitingPlan.neighborhood,
        budget: awaitingPlan.budgetLabel,
        schedule: awaitingPlan.dateTimeLabel,
        items: awaitingPlan.stops.map((s) => ({
          id: s.id,
          activityName: s.title,
          location: awaitingPlan.neighborhood,
          suggestedTime: s.time,
          description: s.subtitle,
          estimatedBudget: `₹${s.estimatedPerPerson}`,
        })),
      },
    });

    router.push(`/chats?id=${encodeURIComponent(selectedConvId)}`);
  };

  const handleSendRainCheck = async () => {
    const existing = plan ?? buildGeneratedPlan();
    const updated: DatePlanRecordV2 = {
      ...existing,
      status: "rain_check_sent",
      rainCheckTime,
      rainCheckNote,
      dateTimeLabel: rainCheckTime,
      updatedAt: new Date().toISOString(),
    };
    writeDatePlanV2(updated);
    await dispatchChatUpdate({
      conversationId: selectedConvId,
      clientMessageId: `cli-rc-${Date.now()}`,
      content: `Suggested a new time: ${rainCheckTime}${
        rainCheckNote.trim() ? ` — "${rainCheckNote.trim()}"` : ""
      }`,
      type: "text",
    });
    router.push(`/chats?id=${encodeURIComponent(selectedConvId)}`);
  };

  const shortArea = (plan?.neighborhood ?? neighborhood).split(",")[0];

  // Page 11 & 53: "It's a date." Confirmed View
  if (step === "confirmed") {
    const confirmedPlan = plan ?? buildGeneratedPlan();
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="DATE PLANNER"
          title="It’s a date."
          subtitle={`You and ${confirmedPlan.partnerName} both accepted the plan.`}
          backHref={`/chats?id=${encodeURIComponent(selectedConvId)}`}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                    {confirmedPlan.dateTimeLabel.toUpperCase()}
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[var(--ink)]">
                    {confirmedPlan.title}.
                  </h2>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {confirmedPlan.neighborhood.split(",")[0]} · ₹
                    {confirmedPlan.estimatedTotalEach} estimated per person
                  </p>
                </div>
                <Check className="h-6 w-6 shrink-0 text-[var(--blue)]" />
              </div>
            </div>

            <div className="space-y-3">
              {confirmedPlan.stops.map((stop) => (
                <div
                  key={stop.id}
                  className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-white p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {stop.time} · {stop.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {stop.order === 1
                        ? "Meet at the café"
                        : "Check venue listings"}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[var(--blue)]">
                    {stop.order}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                router.push(`/chats?id=${encodeURIComponent(selectedConvId)}`)
              }
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
            >
              Back to chat
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 54: "Need a rain check?"
  if (step === "rain-check") {
    const currentPlan = plan ?? buildGeneratedPlan();
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="DATE PLANNER"
          title="Need a rain check?"
          subtitle={`Suggest a new time for ${partnerName} to approve.`}
          onBack={() => setStep("preview")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="rounded-[16px] border border-[var(--line)] bg-white p-4">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Current plan
              </p>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {currentPlan.dateTimeLabel}
              </p>
            </div>

            <div className="rounded-[16px] border border-[var(--line)] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    New time
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {rainCheckTime}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-[var(--blue)]" />
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  "Sunday · 4:00 PM",
                  "Sunday · 6:30 PM",
                  "Next Friday · 7:00 PM",
                ].map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setRainCheckTime(slot)}
                    className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                      rainCheckTime === slot
                        ? "border-[var(--lime-soft)] bg-[var(--lime-soft)] text-[var(--blue)]"
                        : "border-[var(--line)] bg-white text-[var(--ink)]"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <textarea
                rows={4}
                value={rainCheckNote}
                onChange={(e) => setRainCheckNote(e.target.value)}
                placeholder="Add a note (optional)"
                className="w-full rounded-[16px] border border-[var(--line)] bg-white p-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleSendRainCheck()}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
            >
              Send change request
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 41: "Refine the plan"
  if (step === "refine") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="DATE PLANNER"
          title="Refine the plan"
          subtitle="Share what you’d like to change."
          onBack={() => setStep("preview")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--ink)]">
                Quick changes
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_REFINEMENTS.map((tag) => {
                  const selected = refineTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setRefineTags((prev) =>
                          prev.includes(tag)
                            ? prev.filter((t) => t !== tag)
                            : [...prev, tag]
                        )
                      }
                      className={`min-h-[44px] rounded-full border px-4 text-xs font-semibold ${
                        selected
                          ? "border-[var(--lime-soft)] bg-[var(--lime-soft)] text-[var(--blue)]"
                          : "border-[var(--line)] bg-white text-[var(--ink)]"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={4}
              value={refineNote}
              onChange={(e) => setRefineNote(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--line)] bg-white p-4 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
            />

            <button
              type="button"
              onClick={handleGenerateRevised}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
            >
              Generate revised plan
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Pages 8 & 30: "Coffee, then a gig" Plan Result
  if (step === "preview" && plan) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="DATE PLANNER"
          title={plan.title}
          subtitle={`${plan.dateTimeLabel} · ${shortArea}`}
          onBack={() => setStep("builder")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="space-y-3">
              {plan.stops.map((stop) => (
                <div
                  key={stop.id}
                  className="flex items-center justify-between gap-4 rounded-[16px] border border-[var(--line)] bg-white p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {stop.time} · {stop.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {stop.subtitle}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[var(--blue)]">
                    {stop.order}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-[16px] bg-[var(--lime-soft)] p-5">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Estimated ₹{plan.estimatedTotalEach} each
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Confirm venue hours and prices before you head out.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => void handleShareWithPartner()}
                className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
              >
                Share plan with {plan.partnerName}
              </button>
              <button
                type="button"
                onClick={() => setStep("refine")}
                className="v2-btn-secondary w-full"
              >
                Refine plan
              </button>
            </div>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 29: "Make it a date." Builder
  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="chats"
        eyebrow={`CONVERSATION WITH ${partnerName.toUpperCase()}`}
        title="Make it a date."
        subtitle="Pick a few details to get a plan you can share."
        backHref={`/chats?id=${encodeURIComponent(selectedConvId)}`}
      >
        <div className="mx-auto max-w-lg space-y-5">
          {conversations.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedConvId(c.id)}
                  className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                    selectedConvId === c.id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                      : "border-[var(--line)] bg-white text-[var(--ink)]"
                  }`}
                >
                  With {c.participant.name}
                </button>
              ))}
            </div>
          )}

          {/* Neighborhood */}
          <div className="rounded-[16px] border border-[var(--line)] bg-white">
            <button
              type="button"
              onClick={() =>
                setActiveDropdown((d) =>
                  d === "neighborhood" ? null : "neighborhood"
                )
              }
              className="flex min-h-[72px] w-full items-center justify-between px-5 py-4 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Neighborhood
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">{neighborhood}</p>
              </div>
              <ChevronRight
                className={`h-5 w-5 text-[var(--blue)] transition-transform ${
                  activeDropdown === "neighborhood" ? "rotate-90" : ""
                }`}
              />
            </button>
            {activeDropdown === "neighborhood" && (
              <div className="flex flex-wrap gap-2 border-t border-[var(--sage)] px-5 py-4">
                {NEIGHBORHOODS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => {
                      setNeighborhood(area);
                      setActiveDropdown(null);
                    }}
                    className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                      neighborhood === area
                        ? "border-[var(--lime-soft)] bg-[var(--lime-soft)] text-[var(--blue)]"
                        : "border-[var(--line)] bg-white text-[var(--ink)]"
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Budget per person */}
          <div className="rounded-[16px] border border-[var(--line)] bg-white">
            <button
              type="button"
              onClick={() =>
                setActiveDropdown((d) => (d === "budget" ? null : "budget"))
              }
              className="flex min-h-[72px] w-full items-center justify-between px-5 py-4 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Budget per person
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {BUDGETS[budgetIdx]?.label}
                </p>
              </div>
              <ChevronRight
                className={`h-5 w-5 text-[var(--blue)] transition-transform ${
                  activeDropdown === "budget" ? "rotate-90" : ""
                }`}
              />
            </button>
            {activeDropdown === "budget" && (
              <div className="flex flex-wrap gap-2 border-t border-[var(--sage)] px-5 py-4">
                {BUDGETS.map((b, idx) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => {
                      setBudgetIdx(idx);
                      setActiveDropdown(null);
                    }}
                    className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                      budgetIdx === idx
                        ? "border-[var(--lime-soft)] bg-[var(--lime-soft)] text-[var(--blue)]"
                        : "border-[var(--line)] bg-white text-[var(--ink)]"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Vibe */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[var(--ink)]">Vibe</p>
            <div className="flex flex-wrap gap-2.5">
              {(["Cozy", "Outdoors", "Lively"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setVibe(option)}
                  className={`min-h-[48px] rounded-full border px-5 text-xs font-semibold ${
                    vibe === option
                      ? "border-[var(--ink)] bg-[var(--lime-soft)] text-[var(--ink)]"
                      : "border-[var(--line)] bg-white text-[var(--ink)]"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {/* Dietary tags */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[var(--ink)]">Dietary preferences</p>
            <div className="flex flex-wrap gap-2">
              {DIETARY_TAGS.map((tag) => {
                const selected = dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setDietaryTags((prev) =>
                        prev.includes(tag)
                          ? prev.filter((item) => item !== tag)
                          : [...prev, tag]
                      )
                    }
                    className={`min-h-[48px] rounded-full border px-4 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                        : "border-[var(--line)] bg-white text-[var(--muted)] hover:bg-[var(--sage)]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date and time */}
          <div className="rounded-[16px] border border-[var(--line)] bg-white">
            <button
              type="button"
              onClick={() =>
                setActiveDropdown((d) =>
                  d === "datetime" ? null : "datetime"
                )
              }
              className="flex min-h-[72px] w-full items-center justify-between px-5 py-4 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Date and time
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {dateTimeLabel}
                </p>
              </div>
              <ChevronRight
                className={`h-5 w-5 text-[var(--blue)] transition-transform ${
                  activeDropdown === "datetime" ? "rotate-90" : ""
                }`}
              />
            </button>
            {activeDropdown === "datetime" && (
              <div className="flex flex-wrap gap-2 border-t border-[var(--sage)] px-5 py-4">
                {TIMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setDateTimeLabel(t);
                      setActiveDropdown(null);
                    }}
                    className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                      dateTimeLabel === t
                        ? "border-[var(--lime-soft)] bg-[var(--lime-soft)] text-[var(--blue)]"
                        : "border-[var(--line)] bg-white text-[var(--ink)]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          {quotaError && (
            <div
              role="alert"
<<<<<<< HEAD
              className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--magenta)] bg-[var(--magenta-soft)] px-4 py-3 text-xs font-semibold text-[var(--ink)]"
            >
              <span>{quotaError}</span>
=======
              className="flex flex-wrap items-center justify-between gap-2.5 rounded-[16px] border border-[#EE78A4] bg-[#EE78A4]/15 px-4 py-3 text-xs font-semibold text-[#1C2134]"
            >
              <span>{quotaError}</span>
              <Link
                href="/plans"
                className="inline-flex min-h-[36px] items-center rounded-[10px] bg-[#1C2134] px-3 text-xs font-semibold text-white hover:bg-[#2A304A]"
              >
                View Plans
              </Link>
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
            </div>
          )}

          <Link
            href="/plans"
            className="flex items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-[#E8F4F8] px-4 py-3 text-xs font-semibold text-[#1C2134] hover:bg-[#D6EEF8]"
          >
            <span>Subscription &amp; Billing · {summaryLabel}</span>
            <CreditCard className="h-4 w-4 text-[#4F39CE]" />
          </Link>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleGeneratePlan}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
            >
              Generate plan
            </button>
          </div>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
