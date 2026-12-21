"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { writeLocalOnboarding } from "@/lib/local/localDataLayer";

type GenderOption = "Male" | "Female" | "Trans" | "Others";

const GENDER_OPTIONS: GenderOption[] = ["Male", "Female", "Trans", "Others"];

export function AboutYouStep1Screen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();
  const [selected, setSelected] = useState<GenderOption | null>("Female");
  const [showOnProfile, setShowOnProfile] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    if (state.onboarding.gender) {
      setSelected(state.onboarding.gender);
    }
    setShowOnProfile(state.onboarding.showGenderOnProfile);
  }, [hydrated, state.onboarding.gender, state.onboarding.showGenderOnProfile]);

  return (
    <FlowShellV2 guard="onboarding">
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            stepCurrent={1}
            stepTotal={4}
            stepLabel="01 / 04"
            eyebrow="ABOUT YOU"
            title="How do you identify?"
            subtitle="Choose one option for your profile."
            onBack={() => router.push("/security-check/document-verification")}
          />

          {/* Radio option rows */}
          <div
            role="radiogroup"
            aria-label="Gender identity"
            className="space-y-[8px]"
          >
            {GENDER_OPTIONS.map((option) => {
              const isSelected = selected === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelected(option)}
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
                  {/* Label + state subtitle on left (PDF p.18) */}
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

                  {/* Radio indicator on right */}
                  <span
                    aria-hidden="true"
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      border: isSelected
                        ? "5px solid var(--ink)"
                        : "1.5px solid var(--ink)",
                      flexShrink: 0,
                      backgroundColor: isSelected
                        ? "var(--ink)"
                        : "transparent",
                      display: "inline-block",
                      boxSizing: "border-box",
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Show on profile toggle row */}
          <div
            style={{
              backgroundColor: "var(--mist)",
              borderRadius: "var(--radius-card)",
              minHeight: "var(--h-control)",
            }}
            className="flex items-center justify-between gap-[16px] px-[16px] py-[14px]"
          >
            <div className="min-w-0 space-y-[2px]">
              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                Show on my profile
              </p>
              <p
                className="text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                You can change this in Settings
              </p>
            </div>

            {/* Toggle switch */}
            <button
              type="button"
              role="switch"
              aria-checked={showOnProfile}
              onClick={() => setShowOnProfile((v) => !v)}
              aria-label="Show gender on my profile"
              style={{
                minWidth: "var(--touch-min)",
                minHeight: "var(--touch-min)",
              }}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)] focus-visible:ring-offset-2"
            >
              {/* Track */}
              <span
                style={{
                  width: 48,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: showOnProfile ? "var(--ink)" : "var(--slate)",
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "0 3px",
                  transition: "background-color 0.2s",
                  flexShrink: 0,
                }}
              >
                {/* Thumb */}
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    backgroundColor: "var(--white)",
                    display: "inline-block",
                    transform: showOnProfile ? "translateX(20px)" : "translateX(0)",
                    transition: "transform 0.2s",
                    flexShrink: 0,
                  }}
                />
              </span>
              {/* "On" label */}
              <span
                className="ml-[8px] text-[0.875rem] font-semibold leading-[1.25rem]"
                style={{ color: showOnProfile ? "var(--ink)" : "var(--slate)" }}
              >
                {showOnProfile ? "On" : "Off"}
              </span>
            </button>
          </div>
        </div>

        {/* CTA */}
        <Button
          variant="sky"
          disabled={selected === null}
          onClick={() => {
            if (!selected) return;
            try {
              sessionStorage.setItem(
                "onboarding_gender",
                JSON.stringify({ value: selected, showOnProfile })
              );
            } catch { }
            updateState((prev) => ({
              ...prev,
              onboarding: {
                ...prev.onboarding,
                gender: selected,
                showGenderOnProfile: showOnProfile,
              },
            }));
            writeLocalOnboarding({ step1Complete: true });
            router.push("/onboarding/photos");
          }}
        >
          Continue
        </Button>
      </div>
    </FlowShellV2>
  );
}
