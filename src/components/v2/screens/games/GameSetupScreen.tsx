"use client";

import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import type { GameId, GameMode } from "@/lib/v2/v2AppState";

const GAME_TITLES: Record<GameId, string> = {
  "two-truths": "2 Truths & a Lie",
  trivia: "Compatibility Trivia",
  "would-you-rather": "Would You Rather?",
};

export function GameSetupScreen() {
  const router = useRouter();
  const { state, hydrated, updateState } = useV2State();
  const [mode, setMode] = useState<GameMode>("match");

  useEffect(() => {
    if (!hydrated) return;
    setMode(state.games.mode);
  }, [hydrated, state.games.mode]);

  const gameTitle = GAME_TITLES[state.games.selectedGame] ?? "Would You Rather?";

  const handleSubmit = () => {
    updateState((prev) => ({
      ...prev,
      games: {
        ...prev.games,
        mode,
        inviteSent: mode === "match",
        inviteCancelled: false,
        currentQuestionIndex: 1,
      },
    }));
    if (mode === "match") {
      router.push("/games/invite-sent");
    } else {
      router.push("/games/play");
    }
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="ICEBREAKERS"
            title={gameTitle}
            subtitle="Five quick questions. Pick what feels right."
            onBack={() => router.push("/games")}
          />

          <div role="radiogroup" aria-label="Game mode" className="space-y-[12px]">
            {(
              [
                {
                  id: "solo" as const,
                  title: "Play solo",
                  subtitle: "Answer the questions at your own pace.",
                },
                {
                  id: "match" as const,
                  title: "Play with a match",
                  subtitle: "Take turns and compare your answers.",
                },
              ] as const
            ).map((opt) => {
              const selected = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMode(opt.id)}
                  style={{
                    backgroundColor: selected ? "var(--mist)" : "var(--white)",
                    border: selected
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
                      {opt.title}
                    </p>
                    <p
                      className="text-[0.875rem] leading-[1.25rem]"
                      style={{ color: "var(--slate)" }}
                    >
                      {opt.subtitle}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      border: "1.5px solid var(--ink)",
                      backgroundColor: selected ? "var(--ink)" : "transparent",
                      flexShrink: 0,
                    }}
                  />
                </button>
              );
            })}
          </div>

          {mode === "match" && (
            <div
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                color: "var(--ink)",
              }}
              className="flex items-center justify-between gap-[16px] p-[16px]"
            >
              <div className="min-w-0 space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  {state.games.opponentName}
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  Online now
                </p>
              </div>
              <Check className="h-5 w-5 shrink-0" style={{ color: "var(--ink)" }} />
            </div>
          )}
        </div>

        <Button variant="sky" onClick={handleSubmit}>
          {mode === "match" ? "Send game invite" : "Start solo game"}
        </Button>
      </div>
    </FlowShellV2>
  );
}
