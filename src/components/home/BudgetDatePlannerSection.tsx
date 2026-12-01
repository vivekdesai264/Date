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
  "Koramangala",
  "Indiranagar",
  "Bandra",
  "Connaught Place",
] as const;

const VIBES = ["Casual", "Romantic", "Cozy", "Adventure", "Artsy"] as const;
const DIETARY = ["Any", "Vegetarian", "Vegan", "Halal"] as const;

export function BudgetDatePlannerSection({
  isDark = false,
  onShareItineraryToChat,
}: BudgetDatePlannerSectionProps) {
  const [budget, setBudget] = useState(2200);
  const [neighborhood, setNeighborhood] =
    useState<(typeof NEIGHBORHOODS)[number]>("Indiranagar");
  const [vibe, setVibe] = useState<(typeof VIBES)[number]>("Cozy");
  const [dietary, setDietary] = useState<(typeof DIETARY)[number]>("Any");
  const [voucherCode, setVoucherCode] = useState<string | null>(null);

  const stops = useMemo(() => {
    const stop1Cost = Math.round(budget * 0.25);
    const stop2Cost = Math.round(budget * 0.25);
    const stop3Cost = budget - stop1Cost - stop2Cost;

    return [
      {
        step: "1. Coffee & Starters",
        venue:
          neighborhood === "Bandra"
            ? "Subko Specialty Coffee"
            : neighborhood === "Connaught Place"
              ? "United Coffee House"
              : `Third Wave Artisan Roasters (${neighborhood})`,
        timing: "5:00 PM – 6:00 PM",
        costPerPerson: Math.round(stop1Cost / 2),
        photo:
          "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80",
      },
      {
        step: "2. Experiential Activity",
        venue:
          vibe === "Artsy"
            ? `${neighborhood} Indie Gallery & Vinyl Walk`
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
            : "border-[#B8DDF0] bg-[#F2F9FC] text-[#1C2134]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
              <Sparkles className="h-5 w-5 text-[#2ED8C8]" />
              <span>AI Budget Date Planner</span>
            </h1>
            <p
              className={`mt-1 text-xs ${
                isDark ? "text-white/75" : "text-[#545A67]"
              }`}
            >
              Curate a 3-stop itinerary tailored to your budget, neighborhood,
              vibe, and dietary preference.
            </p>
          </div>
          <span className="rounded-full bg-[#1C2134] px-3.5 py-1.5 text-xs font-bold text-[#7DE8E8]">
            Est. ₹{budget} for two
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold">
              Total Budget (₹{budget})
            </label>
            <input
              type="range"
              min={500}
              max={5000}
              step={100}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-[#2ED8C8]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold">
              Neighborhood
            </label>
            <select
              value={neighborhood}
              onChange={(e) =>
                setNeighborhood(e.target.value as (typeof NEIGHBORHOODS)[number])
              }
              className="date2-input-base"
            >
              {NEIGHBORHOODS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold">Dietary</label>
            <select
              value={dietary}
              onChange={(e) =>
                setDietary(e.target.value as (typeof DIETARY)[number])
              }
              className="date2-input-base"
            >
              {DIETARY.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-bold">Vibe</p>
            <div className="flex flex-wrap gap-1.5">
              {VIBES.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVibe(v)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    vibe === v
                      ? "bg-[#2ED8C8] text-[#0E1018]"
                      : isDark
                        ? "border border-[#2A304A] bg-[#22283F] text-white"
                        : "border border-[#B8DDF0] bg-white text-[#102A38]"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>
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
