"use client";

import React from "react";
import { ArrowLeftRight, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { V2_GAME_QUESTIONS } from "@/lib/v2/v2AppState";

export function GameCompleteScreen() {
  const router = useRouter();
  const { state } = useV2State();

  const total = V2_GAME_QUESTIONS.length;
  const score = state.games.completedScore || 4;

  const summaryRows = [
    {
      title: "Coffee and a bookstore",
      subtitle: "You both chose this.",
      matched: true,
    },
    {
      title: "Live music or movie night?",
      subtitle: "You chose different answers.",
      matched: false,
    },
  ];

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="GAME COMPLETE"
            title={`${score} out of ${total}. In sync.`}
            subtitle={`Your results with ${state.games.opponentName} are ready.`}
            onBack={() => router.push("/games")}
          />

          <div
            style={{
              backgroundColor: "var(--mist)",
              color: "var(--ink)",
            }}
            className="mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-full text-[1.5rem] font-semibold"
          >
            {score}/{total}
          </div>

          <div className="space-y-[12px]">
            {summaryRows.map((row) => (
              <Card
                key={row.title}
                variant="paper"
                className="flex items-center justify-between gap-[16px]"
              >
                <div className="min-w-0 space-y-[2px]">
                  <p className="text-[1rem] font-semibold leading-[1.5rem]">
                    {row.title}
                  </p>
                  <p
                    className="text-[0.875rem] leading-[1.25rem]"
                    style={{ color: "var(--slate)" }}
                  >
                    {row.subtitle}
                  </p>
                </div>
                {row.matched ? (
                  <Check className="h-5 w-5 shrink-0" style={{ color: "var(--ink)" }} />
                ) : (
                  <ArrowLeftRight
                    className="h-5 w-5 shrink-0"
                    style={{ color: "var(--ink)" }}
                  />
                )}
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button
            variant="sky"
            onClick={() => router.push("/chats?view=game-result")}
          >
            Open scorecard in chat
          </Button>
          <Button variant="mist" onClick={() => router.push("/games/rematch")}>
            Play again
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
