"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

const QUICK_CHANGES = ["Lower budget", "Earlier start", "Less travel"] as const;

export function RefinePlanScreen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();

  const [selectedChanges, setSelectedChanges] = useState<string[]>([
    "Lower budget",
  ]);
  const [notes, setNotes] = useState(
    "Keep the café and swap the music stop for something quieter."
  );

  useEffect(() => {
    if (!hydrated) return;
    setSelectedChanges(state.planner.refineQuickChanges);
    setNotes(state.planner.refineNotes);
  }, [
    hydrated,
    state.planner.refineQuickChanges,
    state.planner.refineNotes,
  ]);

  const toggleChange = (item: string) => {
    setSelectedChanges((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleRevise = () => {
    const lowerBudget = selectedChanges.includes("Lower budget");
    const earlierStart = selectedChanges.includes("Earlier start");

    updateState((prev) => ({
      ...prev,
      planner: {
        ...prev.planner,
        title: notes.toLowerCase().includes("quieter")
          ? "Coffee, then a quiet bookshop"
          : prev.planner.title,
        dateTime: earlierStart ? "Saturday · 4:00 PM" : prev.planner.dateTime,
        estimatedEach: lowerBudget ? "₹550" : prev.planner.estimatedEach,
        refineQuickChanges: selectedChanges,
        refineNotes: notes,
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
            eyebrow="DATE PLANNER"
            title="Refine the plan"
            subtitle="Share what you’d like to change."
            onBack={() => router.push("/date-planner")}
          />

          <div className="space-y-[10px]">
            <p className="text-[0.875rem] font-semibold leading-[1.25rem]">
              Quick changes
            </p>
            <div className="flex flex-wrap gap-[8px]">
              {QUICK_CHANGES.map((item) => {
                const selected = selectedChanges.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleChange(item)}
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
                    className="cursor-pointer px-[16px] text-[0.875rem] font-semibold hover:bg-[var(--mist)]"
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="sr-only">Describe what to change</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                color: "var(--ink)",
                fontFamily: "var(--font-v2)",
              }}
              className="w-full resize-none p-[16px] text-[0.9375rem] leading-[1.5rem] focus:border-[var(--ink)] focus:outline-none"
            />
          </label>
        </div>

        <Button variant="sky" onClick={handleRevise}>
          Generate revised plan
        </Button>
      </div>
    </FlowShellV2>
  );
}
