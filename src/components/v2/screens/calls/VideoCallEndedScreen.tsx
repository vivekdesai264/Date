"use client";

import React from "react";
import { Check, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";

export function VideoCallEndedScreen() {
  const router = useRouter();

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="VIDEO CALL"
            title="Call ended"
            subtitle="You can return to your conversation."
            onBack={() => router.push("/chats")}
          />

          <div className="py-[16px] text-center">
            <div
              style={{
                backgroundColor: "var(--mist)",
                color: "var(--ink)",
              }}
              className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full"
            >
              <Check className="h-7 w-7" strokeWidth={2.5} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/chats/call/report")}
            style={{
              backgroundColor: "var(--white)",
              border: "1px solid var(--sky-border)",
              borderRadius: "var(--radius-card)",
              minHeight: "var(--touch-min)",
              color: "var(--ink)",
            }}
            className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
          >
            <div className="min-w-0 space-y-[2px]">
              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                Report a concern
              </p>
              <p
                className="text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                Tell us what happened during the call.
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </button>
        </div>

        <Button variant="sky" onClick={() => router.push("/chats")}>
          Back to chat
        </Button>
      </div>
    </FlowShellV2>
  );
}
