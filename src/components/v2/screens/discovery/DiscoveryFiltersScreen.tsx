"use client";

import React, { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import type { DateIntention } from "@/lib/v2/v2AppState";

const DISTANCE_OPTIONS = [5, 15, 25, 50];
const AGE_RANGE_OPTIONS: [number, number][] = [
  [21, 28],
  [23, 31],
  [25, 35],
  [22, 40],
];
const INTENTIONS: DateIntention[] = [
  "Long-term",
  "Short-term",
  "Open to both",
];
const INTEREST_FILTER_OPTIONS = [
  "Coffee, music, and more",
  "Outdoors, books, and art",
  "All saved interests",
];

export function DiscoveryFiltersScreen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();

  const [distanceKm, setDistanceKm] = useState(15);
  const [ageMin, setAgeMin] = useState(23);
  const [ageMax, setAgeMax] = useState(31);
  const [intention, setIntention] = useState<DateIntention>("Long-term");
  const [sharedInterestsLabel, setSharedInterestsLabel] = useState(
    "Coffee, music, and more"
  );

  useEffect(() => {
    if (!hydrated) return;
    setDistanceKm(state.filters.distanceKm);
    setAgeMin(state.filters.ageMin);
    setAgeMax(state.filters.ageMax);
    setIntention(state.filters.intention);
    setSharedInterestsLabel(state.filters.sharedInterestsLabel);
  }, [hydrated, state.filters]);

  const cycleDistance = () => {
    const idx = DISTANCE_OPTIONS.indexOf(distanceKm);
    const next = DISTANCE_OPTIONS[(idx + 1) % DISTANCE_OPTIONS.length];
    setDistanceKm(next);
  };

  const cycleAgeRange = () => {
    const idx = AGE_RANGE_OPTIONS.findIndex(
      ([min, max]) => min === ageMin && max === ageMax
    );
    const [nextMin, nextMax] =
      AGE_RANGE_OPTIONS[(idx + 1) % AGE_RANGE_OPTIONS.length];
    setAgeMin(nextMin);
    setAgeMax(nextMax);
  };

  const cycleInterests = () => {
    const idx = INTEREST_FILTER_OPTIONS.indexOf(sharedInterestsLabel);
    const next =
      INTEREST_FILTER_OPTIONS[(idx + 1) % INTEREST_FILTER_OPTIONS.length];
    setSharedInterestsLabel(next);
  };

  const handleApply = () => {
    updateState((prev) => ({
      ...prev,
      filters: {
        distanceKm,
        ageMin,
        ageMax,
        intention,
        sharedInterestsLabel,
      },
      discovery: {
        ...prev.discovery,
        showEndState: false,
      },
    }));
    router.push("/explore");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="DISCOVERY"
            title="Find your kind."
            subtitle="Fine-tune who shows up in Explore."
            onBack={() => router.push("/explore")}
          />

          <div className="space-y-[12px]">
            {/* Distance */}
            <button
              type="button"
              onClick={cycleDistance}
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--h-control)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <div className="min-w-0 space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  Distance
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  Within {distanceKm} km
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>

            {/* Age range */}
            <button
              type="button"
              onClick={cycleAgeRange}
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--h-control)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <div className="min-w-0 space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  Age range
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {ageMin}–{ageMax}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>

            {/* Date intention */}
            <div className="space-y-[10px] pt-1">
              <p className="text-[0.875rem] font-semibold leading-[1.25rem]">
                Date intention
              </p>
              <div className="flex flex-wrap gap-[8px]">
                {INTENTIONS.map((item) => {
                  const selected = intention === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setIntention(item)}
                      style={{
                        backgroundColor: selected
                          ? "var(--mist)"
                          : "var(--white)",
                        border: selected
                          ? "1.5px solid var(--ink)"
                          : "1px solid var(--sky-border)",
                        borderRadius: "9999px",
                        minHeight: "var(--touch-min)",
                        color: "var(--ink)",
                      }}
                      className="box-border inline-flex cursor-pointer items-center justify-center px-[18px] py-[10px] text-[0.875rem] font-semibold leading-[1.25rem] transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shared interests */}
            <button
              type="button"
              onClick={cycleInterests}
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--h-control)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <div className="min-w-0 space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  Shared interests
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {sharedInterestsLabel}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>

        <Button variant="sky" onClick={handleApply}>
          Apply filters
        </Button>
      </div>
    </FlowShellV2>
  );
}
