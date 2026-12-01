"use client";

import React from "react";
import { MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { V2_GAME_QUESTIONS } from "@/lib/v2/v2AppState";

export function GameLockedScreen() {
  const router = useRouter();
  const { state } = useV2State();

  const lockedIdx =
    state.games.lockedQuestionIndex ??
    Math.max(0, state.games.currentQuestionIndex - 1);
  const question = V2_GAME_QUESTIONS[lockedIdx] ?? V2_GAME_QUESTIONS[1];
  const pickKey = state.games.userAnswers[lockedIdx] ?? "A";
  const pickedTitle =
    pickKey === "A" ? question.optionA.title : question.optionB.title;

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow={`WOULD YOU RATHER? · ${lockedIdx + 1} OF ${V2_GAME_QUESTIONS.length}`}
            title={`Over to ${state.games.opponentName}.`}
            subtitle="Your answer is locked in."
            onBack={() => router.push("/games/play")}
          />

          <div
            style={{
              backgroundColor: "var(--mist)",
              border: "1px solid var(--ink)",
              borderRadius: "var(--radius-card)",
              color: "var(--ink)",
            }}
            className="space-y-2 p-[20px]"
          >
            <div className="flex items-center justify-between gap-4">
              <span
                className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
                style={{ color: "var(--slate)" }}
              >
                YOUR PICK
              </span>
              <MoreHorizontal className="h-4 w-4 shrink-0" style={{ color: "var(--ink)" }} />
            </div>

            <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
              {pickedTitle}.
            </p>
            <p
              className="text-[0.875rem] leading-[1.25rem]"
              style={{ color: "var(--slate)" }}
            >
              You’ll see {state.games.opponentName}’s choice once she answers.
            </p>
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={() => router.push("/chats")}>
            Back to chat
          </Button>
          <Button
            variant="mist"
            onClick={() =>
              router.push(
                lockedIdx >= V2_GAME_QUESTIONS.length - 1
                  ? "/games/complete"
                  : "/games/play"
              )
            }
          >
            Next question
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
