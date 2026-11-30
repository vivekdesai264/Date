"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function VideoCallDeclinedScreen() {
  const router = useRouter();
  const { state } = useV2State();

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="VIDEO CALL"
            title="Call didn’t connect"
            subtitle={`${state.call.matchName} declined the request.`}
            onBack={() => router.push("/chats")}
          />

          <div className="space-y-[24px] py-[16px]">
            <div
              style={{
                backgroundColor: "var(--pink)",
                color: "var(--ink)",
              }}
              className="mx-auto flex h-[76px] w-[76px] items-center justify-center rounded-full text-[1.75rem] font-semibold"
            >
              {state.call.matchInitial}
            </div>

            <Card variant="mist" className="space-y-[4px] border-0">
              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                Keep the conversation going
              </p>
              <p
                className="text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                You can still send {state.call.matchName} a message.
              </p>
            </Card>
          </div>
        </div>

        <Button variant="sky" onClick={() => router.push("/chats")}>
          Back to chat
        </Button>
      </div>
    </FlowShellV2>
  );
}
