"use client";

import React, { useEffect, useState } from "react";
import { ChevronRight, HelpCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { V2_PROMPT_OPTIONS } from "@/lib/v2/v2AppState";

export function PickPromptScreen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();
  const [selectedId, setSelectedId] = useState<string>("sunday");

  useEffect(() => {
    if (!hydrated) return;
    setSelectedId(state.profile.selectedPromptId || "sunday");
  }, [hydrated, state.profile.selectedPromptId]);

  const selectPrompt = (id: string) => {
    const found =
      V2_PROMPT_OPTIONS.find((p) => p.id === id) ?? V2_PROMPT_OPTIONS[0];
    setSelectedId(found.id);
    updateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        selectedPromptId: found.id,
        selectedPromptTitle: found.title,
        promptAnswer:
          prev.profile.selectedPromptId === found.id
            ? prev.profile.promptAnswer
            : found.defaultAnswer,
      },
    }));
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="EDIT PROFILE"
            title="Pick a prompt."
            subtitle="A little personality goes a long way."
            onBack={() => router.push("/profile")}
          />

          <div
            style={{
              backgroundColor: "var(--lime-soft)",
              border: "1px solid var(--ink)",
              borderRadius: "var(--radius-card)",
              color: "var(--ink)",
            }}
            className="space-y-2 p-[20px]"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]">
                GOOD FIRST IMPRESSIONS
              </span>
              <HelpCircle className="h-4 w-4 shrink-0" style={{ color: "var(--ink)" }} />
            </div>
            <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
              Give them an opener.
            </p>
            <p
              className="text-[0.875rem] leading-[1.25rem]"
              style={{ color: "var(--ink)" }}
            >
              Choose a question you’d like to answer.
            </p>
          </div>

          <div className="space-y-[10px]">
            {V2_PROMPT_OPTIONS.map((opt) => {
              const isSelected = selectedId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => selectPrompt(opt.id)}
                  style={{
                    backgroundColor: isSelected
                      ? "var(--mist)"
                      : "var(--white)",
                    border: isSelected
                      ? "1.5px solid var(--ink)"
                      : "1px solid var(--sky-border)",
                    borderRadius: "var(--radius-card)",
                    minHeight: "var(--h-control)",
                    color: "var(--ink)",
                  }}
                  className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left transition-colors hover:bg-[var(--mist)]"
                >
                  <div className="min-w-0 space-y-[2px]">
                    <p className="text-[1rem] font-semibold leading-[1.5rem]">
                      {opt.title}
                    </p>
                    <p
                      className="text-[0.875rem] leading-[1.25rem]"
                      style={{ color: "var(--slate)" }}
                    >
                      {opt.category}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        <Button
          variant="sky"
          onClick={() => {
            selectPrompt(selectedId);
            router.push("/profile/prompts/edit");
          }}
        >
          Use selected prompt
        </Button>
      </div>
    </FlowShellV2>
  );
}
