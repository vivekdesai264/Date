"use client";

import React from "react";
import { RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function GameRematchScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();

  const handleInviteAgain = () => {
    updateState((prev) => ({
      ...prev,
      games: {
        ...prev.games,
        mode: "match",
        inviteSent: true,
        currentQuestionIndex: 0,
        userAnswers: {},
        lockedQuestionIndex: null,
      },
    }));
    router.push("/games/invite-sent");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="ICEBREAKERS"
            title="Run it back?"
            subtitle={`Send a new round to ${state.games.opponentName}.`}
            onBack={() => router.push("/games/complete")}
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
                LAST SCORE · {state.games.completedScore || 4} OF 5
              </span>
              <RotateCw className="h-4 w-4 shrink-0" style={{ color: "var(--ink)" }} />
            </div>

            <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
              New questions.
            </p>
            <p
              className="text-[0.875rem] leading-[1.25rem]"
              style={{ color: "var(--ink)" }}
            >
              Try another round of Would You Rather?
            </p>
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={handleInviteAgain}>
            Invite {state.games.opponentName} again
          </Button>
          <Button variant="mist" onClick={() => router.push("/games")}>
            Choose another game
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
