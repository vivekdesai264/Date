"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function VideoCallIncomingScreen() {
  const router = useRouter();
  const { state } = useV2State();

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <Header
          accentBar
          eyebrow="VIDEO CALL REQUEST"
          title={`${state.call.matchName} wants to call`}
          subtitle="Your camera and mic stay off until you accept."
          onBack={() => router.push("/chats")}
        />

        <div className="py-[28px] text-center">
          <div
            style={{
              backgroundColor: "var(--pink)",
              color: "var(--ink)",
            }}
            className="mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-full text-[1.75rem] font-semibold"
          >
            {state.call.matchInitial}
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button
            variant="sky"
            onClick={() => router.push("/chats/call/active")}
          >
            Accept video call
          </Button>
          <Button
            variant="mist"
            onClick={() => router.push("/chats/call/declined")}
          >
            Decline
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
