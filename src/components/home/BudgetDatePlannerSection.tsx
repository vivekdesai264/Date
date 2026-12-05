"use client";

import React, { useMemo, useState } from "react";
import {
  Clock,
  ExternalLink,
  MapPin,
  QrCode,
  Send,
  Sparkles,
  Ticket,
} from "lucide-react";

interface BudgetDatePlannerSectionProps {
  isDark?: boolean;
  onShareItineraryToChat: (summaryText: string) => void;
}

const NEIGHBORHOODS = [
  "Bandra West, Mumbai",
  "Indiranagar, Bengaluru",
  "Hauz Khas, New Delhi",
  "Koregaon Park, Pune",
] as const;

const VIBES = ["Romantic", "Casual", "Adventure", "Foodie", "Relaxed"] as const;
const DIETARY = ["Any", "Vegetarian", "Vegan", "Halal", "Jain"] as const;

export function BudgetDatePlannerSection({
  isDark = false,
  onShareItineraryToChat,
}: BudgetDatePlannerSectionProps) {
  const [budget, setBudget] = useState(1500);
  const [neighborhood, setNeighborhood] =
    useState<(typeof NEIGHBORHOODS)[number]>("Bandra West, Mumbai");
  const [vibe, setVibe] = useState<(typeof VIBES)[number]>("Romantic");
  const [dietary, setDietary] = useState<(typeof DIETARY)[number]>("Any");
  const [voucherCode, setVoucherCode] = useState<string | null>(null);
  const [planGenerated, setPlanGenerated] = useState(true);

  const stops = useMemo(() => {
    const stop1Cost = Math.round(budget * 0.25);
    const stop2Cost = Math.round(budget * 0.25);
    const stop3Cost = budget - stop1Cost - stop2Cost;

    return [
      {
        step: "1. Coffee & Starters",
        venue:
          neighborhood.startsWith("Bandra")
            ? "Subko Specialty Coffee"
            : neighborhood.startsWith("Hauz Khas")
              ? "Blue Tokai Roasters"
              : `Third Wave Artisan Roasters (${neighborhood})`,
        timing: "5:00 PM – 6:00 PM",
        costPerPerson: Math.round(stop1Cost / 2),
        photo:
          "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80",
      },
      {
        step: "2. Experiential Activity",
        venue:
          vibe === "Foodie"
            ? `${neighborhood} Artisanal Tasting & Walk`
            : vibe === "Adventure"
              ? `${neighborhood} Evening Cycling & Park Trail`
              : `${neighborhood} Bookstore & Botanical Stroll`,
        timing: "6:15 PM – 7:30 PM",
        costPerPerson: Math.round(stop2Cost / 2),
        photo:
          "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=600&q=80",
      },
      {
        step: "3. Dinner & Dessert",
        venue: `${vibe} Bistro & Gelato Bar (${dietary} friendly)`,
        timing: "7:45 PM – 9:30 PM",
        costPerPerson: Math.round(stop3Cost / 2),
        photo:
          "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80",
      },
    ];
  }, [budget, neighborhood, vibe, dietary]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 font-sans">
      <div
        className={`rounded-3xl border p-6 ${
          isDark
            ? "border-[#2A304A] bg-[#16182A] text-white"
            : "border-[#CBE0F7] bg-[#EEF6FD] text-[#1C2134]"
        }`}
      >
        <div className="flex items-start gap-3.5">
          <Sparkles className="mt-0.5 h-6 w-6 shrink-0 text-[#1C2134] dark:text-[#7DE8E8]" />
          <div>
            <h2 className="text-[18px] font-bold">Curate Your Perfect Date</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#334E68] dark:text-white/75">
              AI customizes chronological stops within your exact budget,
              highlighting queer-friendly partner discounts.
            </p>
          </div>
        </div>
      </div>

      {/* Planner Controls */}
      <div
        className={`space-y-5 rounded-3xl border p-6 ${
          isDark
            ? "border-[#2A304A] bg-[#16182A] text-white"
            : "border-[#E5E0E5] bg-white text-[#2A2230]"
        }`}
      >
        {/* Budget Slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
              MAX BUDGET LIMIT
            </span>
            <span className="text-[20px] font-extrabold">₹{budget}</span>
          </div>
          <input
            type="range"
            min={500}
            max={5000}
            step={100}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            aria-label="Maximum budget limit"
            className="w-full accent-[#1C1D22]"
          />
          <div className="flex justify-between text-[11px] text-[#6E6570]">
            <span>₹500 (Budget-friendly)</span>
            <span>₹5,000 (Luxury date)</span>
          </div>
        </div>

        {/* Neighborhood */}
        <div className="space-y-1.5">
          <label
            htmlFor="planner-neighborhood"
            className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]"
          >
            SELECT NEIGHBORHOOD
          </label>
          <select
            id="planner-neighborhood"
            value={neighborhood}
            onChange={(e) =>
              setNeighborhood(
                e.target.value as (typeof NEIGHBORHOODS)[number]
              )
            }
            className={`h-12 w-full rounded-[16px] border px-4 text-[14px] font-semibold focus:outline-none ${
              isDark
                ? "border-[#2A304A] bg-[#0E1018] text-white"
                : "border-[#E5E0E5] bg-white text-[#2A2230]"
            }`}
          >
            {NEIGHBORHOODS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        {/* Date Vibe */}
        <div className="space-y-2">
          <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
            CHOOSE DATE VIBE
          </span>
          <div className="flex flex-wrap gap-2">
            {VIBES.map((item) => {
              const active = vibe === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setVibe(item)}
                  className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                    active
                      ? "border-[#2A2230] bg-[#E6EFF5] text-[#2A2230]"
                      : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
                  }`}
                >
                  {active ? `✓ ${item}` : item}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dietary Preference */}
        <div className="space-y-2">
          <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
            DIETARY PREFERENCE
          </span>
          <div className="flex flex-wrap gap-2">
            {DIETARY.map((item) => {
              const active = dietary === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDietary(item)}
                  className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                    active
                      ? "border-[#1C1D22] bg-[#1C1D22] text-white"
                      : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPlanGenerated(true)}
          className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1C1D22] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
        >
          <Sparkles className="h-4 w-4" />
          <span>{planGenerated ? "Regenerate Date Plan" : "Generate Date Plan"}</span>
        </button>
      </div>

      {/* 3-Stop Curated Itinerary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {stops.map((stop) => (
          <div
            key={stop.step}
            className={`overflow-hidden rounded-3xl border ${
              isDark
                ? "border-[#2A304A] bg-[#16182A] text-white"
                : "border-[#E2E5EF] bg-white text-[#1C2134]"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={stop.photo}
              alt={stop.venue}
              className="h-40 w-full object-cover"
            />
            <div className="space-y-2 p-4">
              <span className="inline-block rounded-full bg-[#E8F4F8] px-2.5 py-0.5 text-[11px] font-bold text-[#102A38]">
                {stop.step}
              </span>
              <h2 className="text-sm font-bold">{stop.venue}</h2>
              <p className="flex items-center gap-1.5 text-xs opacity-75">
                <Clock className="h-3.5 w-3.5 text-[#2ED8C8]" />
                {stop.timing}
              </p>
              <div className="flex items-center justify-between pt-2 text-xs">
                <span className="font-bold">₹{stop.costPerPerson} / person</span>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${stop.venue} ${neighborhood}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#2ED8C8] hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Directions</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Share & Partner Voucher Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            onShareItineraryToChat(
              `📅 Date Plan (${vibe} in ${neighborhood}, ~₹${budget} for two):\n1. ${stops[0].venue} (${stops[0].timing})\n2. ${stops[1].venue} (${stops[1].timing})\n3. ${stops[2].venue} (${stops[2].timing})`
            )
          }
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#1C2134] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#22283F]"
        >
          <Send className="h-4 w-4 text-[#7DE8E8]" />
          <span>Share Itinerary to Chat</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setVoucherCode(`DATE2-${neighborhood.slice(0, 3).toUpperCase()}10`)
          }
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#2ED8C8] px-5 py-2.5 text-sm font-bold text-[#0E1018] hover:bg-[#7DE8E8]"
        >
          <Ticket className="h-4 w-4" />
          <span>Claim 10% Partner Voucher</span>
        </button>
      </div>

      {voucherCode && (
        <div
          className={`flex items-center justify-between gap-4 rounded-2xl border p-4 ${
            isDark
              ? "border-[#2ED8C8]/40 bg-[#16182A] text-white"
              : "border-[#B8DDF0] bg-[#E5FAFA] text-[#063838]"
          }`}
        >
          <div className="flex items-center gap-3">
            <QrCode className="h-9 w-9 animate-pulse text-[#2ED8C8]" />
            <div>
              <p className="text-sm font-bold">
                10% Partner Discount Unlocked: {voucherCode}
              </p>
              <p className="text-xs opacity-80">
                Show this QR code at any stop in {neighborhood} to redeem.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setVoucherCode(null)}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
