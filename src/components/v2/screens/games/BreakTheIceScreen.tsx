"use client";

import React, { useState } from "react";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppShellV2 } from "@/components/v2/shell/AppShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import type { GameId } from "@/lib/v2/v2AppState";

interface GameOption {
  id: GameId;
  title: string;
  subtitle: string;
  bg: string;
  border: string;
}

const GAME_OPTIONS: GameOption[] = [
  {
    id: "two-truths",
    title: "2 Truths & a Lie",
    subtitle: "Spot the story that doesn’t add up.",
    bg: "var(--mist)",
    border: "var(--sky-border)",
  },
  {
    id: "trivia",
    title: "Compatibility Trivia",
    subtitle: "Guess each other’s answers.",
    bg: "var(--pink-soft)",
    border: "var(--pink-soft)",
  },
  {
    id: "would-you-rather",
    title: "Would You Rather?",
    subtitle: "Make quick picks and compare.",
    bg: "var(--lime-soft)",
    border: "var(--lime-soft)",
  },
];

export function BreakTheIceScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();
  const [selectedGame, setSelectedGame] = useState<GameId>(
    state.games.selectedGame
  );

  const launchGame = (gameId: GameId) => {
    setSelectedGame(gameId);
    updateState((prev) => ({
      ...prev,
      games: {
        ...prev.games,
        selectedGame: gameId,
      },
    }));
    router.push("/games/setup");
  };

  return (
    <AppShellV2 activeTab="home">
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            hideBackSlot
            accentBar
            eyebrow="ICEBREAKERS"
            title="Break the ice."
            subtitle="Play solo or invite one of your matches."
          />

          <div className="space-y-[12px]">
            {GAME_OPTIONS.map((game) => {
              const isSelected = selectedGame === game.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => launchGame(game.id)}
                  aria-pressed={isSelected}
                  style={{
                    backgroundColor: game.bg,
                    border: `1px solid ${game.border}`,
                    borderRadius: "var(--radius-card)",
                    minHeight: "var(--touch-min)",
                    color: "var(--ink)",
                  }}
                  className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left transition-opacity hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
                >
                  <div className="min-w-0 space-y-[2px]">
                    <p className="text-[1rem] font-semibold leading-[1.5rem]">
                      {game.title}
                    </p>
                    <p
                      className="text-[0.875rem] font-normal leading-[1.25rem]"
                      style={{
                        color:
                          game.bg === "var(--mist)"
                            ? "var(--slate)"
                            : "var(--ink)",
                      }}
                    >
                      {game.subtitle}
                    </p>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0"
                    style={{ color: "var(--ink)" }}
                  />
                </button>
              );
            })}
          </div>

          <Card variant="mist" className="space-y-[4px] border-0">
            <p className="text-[1rem] font-semibold leading-[1.5rem]">
              Last played with {state.games.opponentName}
            </p>
            <p
              className="text-[0.875rem] font-normal leading-[1.25rem]"
              style={{ color: "var(--slate)" }}
            >
              {state.games.lastPlayedSummary}
            </p>
          </Card>
        </div>

        <Button variant="sky" onClick={() => launchGame(selectedGame)}>
          Start a game
        </Button>
      </div>
    </AppShellV2>
  );
}
