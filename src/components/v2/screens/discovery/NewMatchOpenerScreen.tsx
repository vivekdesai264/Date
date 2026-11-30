"use client";

import React, { useState } from "react";
import { Music, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { ComposerBar } from "@/components/v2/ui/ComposerBar";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

const OPENER_PROMPTS = [
  "What’s your best gig memory?",
  "Small venue or big festival?",
];

export function NewMatchOpenerScreen() {
  const router = useRouter();
  const { updateState } = useV2State();
  const [draft, setDraft] = useState("");

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    updateState((prev) => ({
      ...prev,
      activeThreadId: "thread-maya",
      threads: prev.threads.map((t) =>
        t.id === "thread-maya"
          ? {
            ...t,
            expired: false,
            messages: [
              ...t.messages,
              {
                id: `opener-${Date.now()}`,
                sender: "me",
                text: trimmed,
                timestamp: "TODAY",
              },
            ],
          }
          : t
      ),
    }));
    router.push("/chats");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="NEW MATCH"
            title="Make the first move."
            subtitle="You and Maya both saved live music."
            onBack={() => router.push("/match")}
          />

          <div
            style={{
              backgroundColor: "var(--pink)",
              border: "1px solid var(--ink)",
              borderRadius: "var(--radius-card)",
              color: "var(--ink)",
            }}
            className="space-y-3 p-[20px]"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]">
                SHARED INTEREST
              </span>
              <Music className="h-4 w-4 shrink-0" style={{ color: "var(--ink)" }} />
            </div>

            <div className="space-y-1">
              <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
                Start with a gig.
              </p>
              <p
                className="text-[0.875rem] font-normal leading-[1.25rem]"
                style={{ color: "var(--ink)" }}
              >
                Ask about the last show she went to.
              </p>
            </div>
          </div>

          <div className="space-y-[12px]">
            {OPENER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setDraft(prompt)}
                style={{
                  backgroundColor: "var(--white)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-card)",
                  minHeight: "var(--touch-min)",
                  color: "var(--ink)",
                }}
                className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
              >
                <div className="min-w-0 space-y-[2px]">
                  <p className="text-[1rem] font-semibold leading-[1.5rem]">
                    {prompt}
                  </p>
                  <p
                    className="text-[0.875rem] font-normal leading-[1.25rem]"
                    style={{ color: "var(--slate)" }}
                  >
                    Tap to add to your message.
                  </p>
                </div>
                <Plus className="h-4 w-4 shrink-0" style={{ color: "var(--ink)" }} />
              </button>
            ))}
          </div>
        </div>

        <ComposerBar
          value={draft}
          onChange={setDraft}
          onSend={handleSend}
          placeholder="Write a message..."
        />
      </div>
    </FlowShellV2>
  );
}
