"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function VideoCallRequestScreen() {
  const router = useRouter();
  const { state } = useV2State();

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <Header
          accentBar
          eyebrow="CONVERSATION WITH MAYA"
          title="Video call requested"
          subtitle={`The call connects once ${state.call.matchName} accepts.`}
          onBack={() => router.push("/chats")}
        />

        <div className="space-y-[16px] py-[24px] text-center">
          <div
            style={{
              backgroundColor: "var(--pink)",
              color: "var(--ink)",
            }}
            className="mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-full text-[1.75rem] font-semibold"
          >
            {state.call.matchInitial}
          </div>

          <p className="text-[1rem] font-semibold leading-[1.5rem]">
            Waiting for {state.call.matchName}…
          </p>
        </div>

        <div className="space-y-[12px]">
          <Button variant="mist" onClick={() => router.push("/chats")}>
            Cancel request
          </Button>
          <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
            <Button
              variant="secondary"
              onClick={() => router.push("/chats/call/active")}
            >
              Simulate accept
            </Button>
            <Button
              variant="secondary"
              onClick={() => router.push("/chats/call/incoming")}
            >
              Incoming preview
            </Button>
          </div>
        </div>
      </div>
    </FlowShellV2>
  );
}
