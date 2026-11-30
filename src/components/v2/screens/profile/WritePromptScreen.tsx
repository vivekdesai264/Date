"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

const MAX_LENGTH = 160;

export function WritePromptScreen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();

  const [answer, setAnswer] = useState(
    "A bakery run, a long walk, and finding a record I didn’t know I needed."
  );
  const [showOnProfile, setShowOnProfile] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    setAnswer(state.profile.promptAnswer);
    setShowOnProfile(state.profile.showPromptOnProfile);
  }, [
    hydrated,
    state.profile.promptAnswer,
    state.profile.showPromptOnProfile,
  ]);

  const handleSave = () => {
    updateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        promptAnswer: answer.trim() || prev.profile.promptAnswer,
        showPromptOnProfile: showOnProfile,
      },
    }));
    router.push("/profile");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow={state.profile.selectedPromptTitle.toUpperCase()}
            title="Make it yours."
            subtitle="Give someone a detail they can reply to."
            onBack={() => router.push("/profile/prompts")}
          />

          <div
            style={{
              backgroundColor: "var(--white)",
              border: "1px solid var(--sky-border)",
              borderRadius: "var(--radius-card)",
            }}
            className="space-y-2 p-[16px]"
          >
            <label className="block">
              <span className="sr-only">Your prompt answer</span>
              <textarea
                value={answer}
                maxLength={MAX_LENGTH}
                onChange={(e) => setAnswer(e.target.value)}
                rows={4}
                style={{
                  color: "var(--ink)",
                  fontFamily: "var(--font-v2)",
                }}
                className="w-full resize-none bg-transparent text-[0.9375rem] leading-[1.5rem] focus:outline-none"
              />
            </label>
            <p
              className="text-right text-[0.8125rem] font-semibold leading-[1rem]"
              style={{ color: "var(--ink)" }}
            >
              {answer.length} / {MAX_LENGTH}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={showOnProfile}
            onClick={() => setShowOnProfile((v) => !v)}
            style={{
              backgroundColor: "var(--mist)",
              borderRadius: "var(--radius-card)",
              minHeight: "var(--h-control)",
              color: "var(--ink)",
            }}
            className="flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
          >
            <div className="min-w-0 space-y-[2px]">
              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                Show it on my profile
              </p>
              <p
                className="text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                You can swap this prompt any time.
              </p>
            </div>
            <span
              className="shrink-0 text-[0.875rem] font-semibold leading-[1.25rem]"
              style={{ color: showOnProfile ? "var(--ink)" : "var(--slate)" }}
            >
              {showOnProfile ? "On" : "Off"}
            </span>
          </button>
        </div>

        <Button
          variant="sky"
          disabled={!answer.trim()}
          onClick={handleSave}
        >
          Save prompt
        </Button>
      </div>
    </FlowShellV2>
  );
}
