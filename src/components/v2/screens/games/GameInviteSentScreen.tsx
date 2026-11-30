"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function GameInviteSentScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();

  const handleCancelInvite = () => {
    updateState((prev) => ({
      ...prev,
      games: {
        ...prev.games,
        inviteSent: false,
        inviteCancelled: true,
      },
    }));
    router.push("/games/setup");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="WOULD YOU RATHER?"
            title="Invite sent"
            subtitle={`${state.games.opponentName} can accept the invite from your chat.`}
            onBack={() => router.push("/games/setup")}
          />

          <div className="space-y-[24px] py-[20px]">
            <div
              style={{
                backgroundColor: "var(--pink)",
                color: "var(--ink)",
              }}
              className="mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-full text-[1.75rem] font-semibold"
            >
              {state.games.opponentInitial}
            </div>

            <Card variant="mist" className="space-y-[4px] border-0">
              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                Waiting for {state.games.opponentName}
              </p>
              <p
                className="text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                You can leave this screen while you wait.
              </p>
            </Card>
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={() => router.push("/chats")}>
            Open chat
          </Button>
          <Button variant="mist" onClick={handleCancelInvite}>
            Cancel invite
          </Button>
          <Button variant="secondary" onClick={() => router.push("/games/play")}>
            Jump into round
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
