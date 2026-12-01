"use client";

import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function ExpiredConversationScreen() {
  const router = useRouter();
  const { updateState } = useV2State();
  const [requested, setRequested] = useState(false);

  const handleRequestRematch = () => {
    setRequested(true);
    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.expired ? { ...t, rematchRequested: true, expired: false } : t
      ),
    }));
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="EXPIRED CONVERSATION"
            title="Pick it back up?"
            subtitle="Your old conversation has expired."
            onBack={() => router.push("/chats")}
          />

          <div
            style={{
              backgroundColor: "var(--mist)",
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
                REMATCH REQUEST
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0" style={{ color: "var(--ink)" }} />
            </div>

            <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
              {requested ? "Rematch request sent." : "Say hi again."}
            </p>
            <p
              className="text-[0.875rem] leading-[1.25rem]"
              style={{ color: "var(--slate)" }}
            >
              A new chat opens if Maya accepts.
            </p>
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button
            variant="sky"
            onClick={() => {
              if (!requested) {
                handleRequestRematch();
              } else {
                router.push("/chats");
              }
            }}
          >
            {requested ? "Open chats" : "Request rematch"}
          </Button>
          <Button variant="mist" onClick={() => router.push("/chats")}>
            Back to chats
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
