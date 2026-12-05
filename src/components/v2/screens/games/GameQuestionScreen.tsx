"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { V2_GAME_QUESTIONS } from "@/lib/v2/v2AppState";

export function GameQuestionScreen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();

  const questionIndex = Math.min(
    Math.max(state.games.currentQuestionIndex, 0),
    V2_GAME_QUESTIONS.length - 1
  );
  const question = V2_GAME_QUESTIONS[questionIndex] ?? V2_GAME_QUESTIONS[1];

  const [selected, setSelected] = useState<"A" | "B">(
    state.games.userAnswers[questionIndex] ?? "A"
  );

  useEffect(() => {
    if (!hydrated) return;
    setSelected(state.games.userAnswers[questionIndex] ?? "A");
  }, [hydrated, questionIndex, state.games.userAnswers]);

  const handleLockIn = () => {
    const nextAnswers = {
      ...state.games.userAnswers,
      [questionIndex]: selected,
    };

    const isLast = questionIndex >= V2_GAME_QUESTIONS.length - 1;
    const agreementCount = V2_GAME_QUESTIONS.reduce((sum, q, idx) => {
      const userPick = nextAnswers[idx] ?? "A";
      return sum + (userPick === q.mayaPick ? 1 : 0);
    }, 0);

    updateState((prev) => ({
      ...prev,
      games: {
        ...prev.games,
        userAnswers: nextAnswers,
        lockedQuestionIndex: questionIndex,
        currentQuestionIndex: isLast ? questionIndex : questionIndex + 1,
        completedScore: agreementCount,
        lastPlayedSummary: `You agreed on ${agreementCount} of ${V2_GAME_QUESTIONS.length} answers.`,
      },
    }));

    if (isLast) {
      router.push("/games/complete");
    } else {
      router.push("/games/locked");
    }
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow={`WOULD YOU RATHER? · ${questionIndex + 1} OF ${V2_GAME_QUESTIONS.length}`}
            title="Pick your plot twist."
            subtitle={`${state.games.opponentName} has answered. It’s your turn.`}
            onBack={() => router.push("/games/setup")}
          />

          <div role="radiogroup" aria-label="Question options" className="space-y-[12px]">
            {(
              [
                { key: "A" as const, data: question.optionA },
                { key: "B" as const, data: question.optionB },
              ] as const
            ).map((choice) => {
              const isSelected = selected === choice.key;
              return (
                <button
                  key={choice.key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelected(choice.key)}
                  style={{
                    backgroundColor: isSelected ? "var(--mist)" : "var(--white)",
                    border: isSelected
                      ? "1.5px solid var(--ink)"
                      : "1px solid var(--sky-border)",
                    borderRadius: "var(--radius-card)",
                    minHeight: "var(--h-control)",
                    color: "var(--ink)",
                  }}
                  className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                >
                  <div className="min-w-0 space-y-[2px]">
                    <p className="text-[1rem] font-semibold leading-[1.5rem]">
                      {choice.data.title}
                    </p>
                    <p
                      className="text-[0.875rem] leading-[1.25rem]"
                      style={{ color: "var(--slate)" }}
                    >
                      {choice.data.subtitle}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      border: "1.5px solid var(--ink)",
                      backgroundColor: isSelected ? "var(--ink)" : "transparent",
                      flexShrink: 0,
                    }}
                  />
                </button>
              );
            })}
          </div>

          <Card variant="mist" className="space-y-[4px] border-0">
            <p className="text-[1rem] font-semibold leading-[1.5rem]">
              Answers reveal together
            </p>
            <p
              className="text-[0.875rem] leading-[1.25rem]"
              style={{ color: "var(--slate)" }}
            >
              You’ll see {state.games.opponentName}’s pick after you submit.
            </p>
          </Card>
        </div>

        <Button variant="sky" onClick={handleLockIn}>
          Lock in answer
        </Button>
      </div>
    </FlowShellV2>
  );
}
