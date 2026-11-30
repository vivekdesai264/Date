"use client";

import React, { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

const NEIGHBORHOODS = [
  "Indiranagar, Bengaluru",
  "Koramangala, Bengaluru",
  "Church Street, Bengaluru",
];
const BUDGETS = ["₹500–₹1,000", "₹1,000–₹2,000", "Under ₹500"];
const VIBES = ["Cozy", "Outdoors", "Lively"] as const;
const DATE_TIMES = [
  "Saturday · 5:30 PM",
  "Sunday · 4:00 PM",
  "Friday · 7:00 PM",
];

export function DatePlannerFormScreen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();

  const [neighborhood, setNeighborhood] = useState("Indiranagar, Bengaluru");
  const [budget, setBudget] = useState("₹500–₹1,000");
  const [vibe, setVibe] = useState<(typeof VIBES)[number]>("Cozy");
  const [dateTime, setDateTime] = useState("Saturday · 5:30 PM");

  useEffect(() => {
    if (!hydrated) return;
    setNeighborhood(state.planner.neighborhood);
    setBudget(state.planner.budget);
    setVibe(state.planner.vibe);
    setDateTime(state.planner.dateTime);
  }, [hydrated, state.planner]);

  const cycle = <T,>(arr: readonly T[], current: T, setter: (v: T) => void) => {
    const idx = arr.indexOf(current);
    setter(arr[(idx + 1) % arr.length]);
  };

  const handleGenerate = () => {
    const estimatedEach =
      budget === "Under ₹500"
        ? "₹450"
        : budget === "₹1,000–₹2,000"
          ? "₹1,400"
          : "₹800";

    const title =
      vibe === "Outdoors"
        ? "Walk, then sunset coffee"
        : vibe === "Lively"
          ? "Street food, then live jazz"
          : "Coffee, then a gig";

    updateState((prev) => ({
      ...prev,
      planner: {
        ...prev.planner,
        title,
        neighborhood,
        budget,
        vibe,
        dateTime,
        estimatedEach,
        status: "draft",
      },
    }));
    router.push("/date-planner");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="CONVERSATION WITH MAYA"
            title="Make it a date."
            subtitle="Pick a few details to get a plan you can share."
            onBack={() => router.push("/chats")}
          />

          <div className="space-y-[12px]">
            {/* Neighborhood */}
            <button
              type="button"
              onClick={() =>
                cycle(NEIGHBORHOODS, neighborhood, setNeighborhood)
              }
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--h-control)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
            >
              <div className="space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  Neighborhood
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {neighborhood}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>

            {/* Budget per person */}
            <button
              type="button"
              onClick={() => cycle(BUDGETS, budget, setBudget)}
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--h-control)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
            >
              <div className="space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  Budget per person
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {budget}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>

            {/* Vibe */}
            <div className="space-y-[10px] pt-1">
              <p className="text-[0.875rem] font-semibold leading-[1.25rem]">
                Vibe
              </p>
              <div className="flex flex-wrap gap-[8px]">
                {VIBES.map((item) => {
                  const selected = vibe === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setVibe(item)}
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
                      className="cursor-pointer px-[18px] text-[0.875rem] font-semibold hover:bg-[var(--mist)]"
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date and time */}
            <button
              type="button"
              onClick={() => cycle(DATE_TIMES, dateTime, setDateTime)}
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--h-control)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
            >
              <div className="space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  Date and time
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {dateTime}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>

        <Button variant="sky" onClick={handleGenerate}>
          Generate plan
        </Button>
      </div>
    </FlowShellV2>
  );
}
