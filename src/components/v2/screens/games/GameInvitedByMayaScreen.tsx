"use client";

import React from "react";
import { HelpCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function GameInvitedByMayaScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();

  const handleAccept = () => {
    updateState((prev) => ({
      ...prev,
      games: {
        ...prev.games,
        incomingInvitePending: false,
        currentQuestionIndex: 1,
      },
    }));
    router.push("/games/play");
  };

  const handleDecline = () => {
    updateState((prev) => ({
      ...prev,
      games: {
        ...prev.games,
        incomingInvitePending: false,
      },
    }));
    router.push("/chats");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="ICEBREAKERS"
            title={`${state.games.opponentName}’s game invite`}
            subtitle="Five quick questions to see where you agree."
            onBack={() => router.push("/chats")}
          />

          <div
            style={{
              backgroundColor: "rgba(238, 120, 164, 0.28)",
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
                INVITED BY {state.games.opponentName.toUpperCase()}
              </span>
              <HelpCircle className="h-4 w-4 shrink-0" style={{ color: "var(--ink)" }} />
            </div>
            <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
              Would You Rather?
            </p>
            <p
              className="text-[0.875rem] leading-[1.25rem]"
              style={{ color: "var(--slate)" }}
            >
              Play together in the same session.
            </p>
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={handleAccept}>
            Accept invite
          </Button>
          <Button variant="mist" onClick={handleDecline}>
            Decline
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
