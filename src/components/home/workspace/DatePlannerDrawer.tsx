"use client";

import React, { useState } from "react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import {
  AiServiceError,
  aiService,
  type DateItineraryItem,
} from "@/services/ai/aiService";
import type { DatePlanChatPayload } from "@/services/chat/types";

interface DatePlannerDrawerProps {
  conversationId: string;
  matchName: string;
  initialLocation?: string;
  onSharePlan: (plan: DatePlanChatPayload) => void;
  onClose: () => void;
}

const BUDGET_TIERS = ["Budget-Friendly", "Moderate", "Upscale"] as const;

const VIBE_OPTIONS = [
  "Coffee & Walk",
  "Dinner & Drinks",
  "Activity & Fun",
  "Cultural",
] as const;

export function DatePlannerDrawer({
  conversationId,
  matchName,
  initialLocation = "",
  onSharePlan,
  onClose,
}: DatePlannerDrawerProps) {
  const [location, setLocation] = useState(
    initialLocation || "Bandra West, Mumbai"
  );
  const [budget, setBudget] = useState<string>("Moderate");
  const [vibe, setVibe] = useState<string>("Coffee & Walk");
  const [dayTime, setDayTime] = useState("Saturday, 6:30 PM");

  const [formError, setFormError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [planTitle, setPlanTitle] = useState("");
  const [items, setItems] = useState<DateItineraryItem[]>([]);
  const [acceptedIds, setAcceptedIds] = useState<string[]>([]);
  const [isMock, setIsMock] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;

    setFormError(null);
    if (!location.trim()) {
      setFormError("Please enter a location or neighborhood.");
      return;
    }

    setGenerating(true);
    try {
      const response = await aiService.generateDatePlan({
        conversationId,
        budget,
        location: location.trim(),
        vibe,
        date: dayTime.trim() || "Saturday",
        time: "18:30",
        duration: "2–3 hours",
        matchName,
      });
      setPlanTitle(
        response.planTitle ?? `${vibe} Date in ${location.trim()}`
      );
      const nextItems = (response.items ?? []).slice(0, 3);
      setItems(nextItems);
      setAcceptedIds(nextItems.map((item) => item.id));
      setIsMock(Boolean(response.isMockResponse));
    } catch (err) {
      setFormError(
        err instanceof AiServiceError
          ? err.message
          : "Unable to generate a date itinerary right now."
      );
    } finally {
      setGenerating(false);
    }
  };

  const toggleAccepted = (id: string) => {
    setAcceptedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleShareItinerary = () => {
    const selectedItems = items.filter((item) => acceptedIds.includes(item.id));
    if (selectedItems.length === 0) {
      setFormError("Select at least one stop before sharing in chat.");
      return;
    }

    onSharePlan({
      planTitle: planTitle || `${vibe} Date in ${location.trim()}`,
      vibe,
      location: location.trim(),
      budget,
      schedule: dayTime.trim() || "Saturday, 6:30 PM",
      items: selectedItems,
    });
    onClose();
  };

  return (
    <div className="flex h-full w-full flex-col bg-white font-helvetica text-[#18191B]">
      {/* Drawer Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#E5E4DF] px-4 py-3.5">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-[#18191B]">Date Planner</h3>
          <p className="mt-0.5 text-xs text-[#5C6066]">
            Plan a curated multi-stop date with {matchName}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Date Planner"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E5E4DF] text-sm font-bold text-[#5C6066] transition-colors hover:bg-[#F5F4F0] hover:text-[#18191B]"
        >
          ×
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {formError && <StatusBanner variant="error" message={formError} />}

        <form onSubmit={(e) => void handleGenerate(e)} className="space-y-4">
          <div>
            <label
              htmlFor="planner-location"
              className="block text-xs font-semibold text-[#18191B]"
            >
              Location / Neighborhood
            </label>
            <input
              id="planner-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Bandra West, Mumbai"
              className="mt-1.5 w-full rounded-xl border border-[#E5E4DF] bg-[#F5F4F0] px-3 py-2 text-sm text-[#18191B] focus:border-[#1E2246] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-[#18191B]">Budget Tier</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {BUDGET_TIERS.map((tier) => {
                const active = budget === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setBudget(tier)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#1E2246] text-white"
                        : "border border-[#E5E4DF] bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
                    }`}
                  >
                    {tier}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#18191B]">Date Vibe</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {VIBE_OPTIONS.map((opt) => {
                const active = vibe === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setVibe(opt)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#1E2246] text-white"
                        : "border border-[#E5E4DF] bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="planner-daytime"
              className="block text-xs font-semibold text-[#18191B]"
            >
              Day &amp; Time
            </label>
            <input
              id="planner-daytime"
              type="text"
              value={dayTime}
              onChange={(e) => setDayTime(e.target.value)}
              placeholder="e.g., Saturday, 6:30 PM"
              className="mt-1.5 w-full rounded-xl border border-[#E5E4DF] bg-[#F5F4F0] px-3 py-2 text-sm text-[#18191B] focus:border-[#1E2246] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full rounded-xl bg-[#1E2246] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#151833] disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate Date Itinerary"}
          </button>
        </form>

        {/* Generated Preview */}
        {items.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-[#E5E4DF] bg-[#F8F9FC] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#18191B]">{planTitle}</p>
              <span className="rounded-full bg-[#E5F0F8] px-2 py-0.5 text-[10px] font-semibold text-[#18191B]">
                {budget}
              </span>
            </div>

            {isMock && (
              <p className="text-[11px] text-[#5C6066]">
                Local preview itinerary — tap stops to include/exclude.
              </p>
            )}

            <ul className="space-y-2">
              {items.map((stop, idx) => {
                const included = acceptedIds.includes(stop.id);
                return (
                  <li
                    key={stop.id}
                    className={`rounded-xl border p-2.5 text-xs transition-colors ${
                      included
                        ? "border-[#1E2246]/30 bg-white"
                        : "border-[#E5E4DF] bg-[#F5F4F0] opacity-60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#18191B]">
                          Stop {idx + 1}: {stop.activityName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5C6066]">
                          {stop.location} · {stop.suggestedTime}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleAccepted(stop.id)}
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          included
                            ? "bg-[#1E2246] text-white"
                            : "bg-white text-[#5C6066]"
                        }`}
                      >
                        {included ? "Included" : "Include"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={handleShareItinerary}
              className="w-full rounded-xl bg-[#1E2246] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#151833]"
            >
              Share Itinerary in Chat
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
