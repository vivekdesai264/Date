"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/v2/ui/Button";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { writeLocalOnboarding } from "@/lib/local/localDataLayer";

type GenderPreference = "Male" | "Female" | "Trans" | "Others";

const PREFERENCE_OPTIONS: GenderPreference[] = [
  "Male",
  "Female",
  "Trans",
  "Others",
];

export function AboutYouStep2Screen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();

  const [selected, setSelected] = useState<Set<GenderPreference>>(
    () => new Set<GenderPreference>(["Male", "Trans"])
  );

  useEffect(() => {
    if (!hydrated) return;
    if (state.onboarding.interestedIn.length > 0) {
      setSelected(new Set<GenderPreference>(state.onboarding.interestedIn));
    }
  }, [hydrated, state.onboarding.interestedIn]);

  const toggle = (option: GenderPreference) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(option)) {
        next.delete(option);
      } else {
        next.add(option);
      }
      return next;
    });
  };

  const canContinue = selected.size > 0;

  const handleContinue = () => {
    if (!canContinue) return;
    const picked = Array.from(selected);
    try {
      sessionStorage.setItem("onboarding_preference", JSON.stringify(picked));
    } catch { }
    updateState((prev) => ({
      ...prev,
      onboarding: {
        ...prev.onboarding,
        interestedIn: picked,
      },
    }));
    writeLocalOnboarding({ step2Complete: true });
    router.push("/onboarding/complete");
  };

  return (
    <FlowShellV2 guard="onboarding">
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            stepCurrent={2}
            stepTotal={4}
            stepLabel="02 / 04"
            eyebrow="ABOUT YOU"
            title="Who would you meet?"
            subtitle="Choose one or more options."
            onBack={() => router.push("/onboarding/personal-info")}
          />

          {/* Multi-select option rows */}
          <div
            role="group"
            aria-label="Who would you like to meet"
            className="space-y-[8px]"
          >
            {PREFERENCE_OPTIONS.map((option) => {
              const isSelected = selected.has(option);
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggle(option)}
                  style={{
                    backgroundColor: isSelected
                      ? "var(--lime-soft)"
                      : "var(--sage)",
                    border: isSelected
                      ? "1.5px solid var(--ink)"
                      : "1px solid var(--line)",
                    borderRadius: "12px",
                    minHeight: "var(--h-control)",
                    color: "var(--ink)",
                  }}
                  className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] px-[16px] py-[14px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)] focus-visible:ring-offset-2"
                >
                  {/* Option label + state subtitle */}
                  <div className="min-w-0 space-y-[2px]">
                    <p className="text-[1rem] font-semibold leading-[1.5rem]">
                      {option}
                    </p>
                    <p
                      className="text-[0.875rem] leading-[1.25rem]"
                      style={{ color: "var(--slate)" }}
                    >
                      {isSelected ? "Selected" : "Select option"}
                    </p>
                  </div>

                  {/* Right-side: checkmark when selected, plus icon when not */}
                  {isSelected ? (
                    <Check
                      style={{ color: "var(--ink)" }}
                      className="h-5 w-5 shrink-0"
                      strokeWidth={2.5}
                    />
                  ) : (
                    <Plus
                      style={{ color: "var(--slate)" }}
                      className="h-5 w-5 shrink-0"
                      strokeWidth={2}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* CTA — enabled as soon as ≥1 option is selected */}
        <Button
          variant="sky"
          disabled={!canContinue}
          onClick={handleContinue}
        >
          Continue
        </Button>
      </div>
    </FlowShellV2>
  );
}
