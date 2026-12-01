"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { ComposerBar } from "@/components/v2/ui/ComposerBar";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function PrivateAiCoachScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();
  const [draft, setDraft] = useState("");

  const handleAsk = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const suggestion =
      "Want to keep it relaxed with coffee or a quick walk this Saturday?";
    updateState((prev) => ({
      ...prev,
      aiCoach: {
        messages: [
          ...prev.aiCoach.messages,
          { id: `u-${Date.now()}`, sender: "me", text: trimmed },
          {
            id: `c-${Date.now() + 1}`,
            sender: "coach",
            title: "Try a relaxed invite",
            text: `“${suggestion}”`,
          },
        ],
        lastSuggestedReply: suggestion,
      },
    }));
    setDraft("");
  };

  const handleUseInChat = () => {
    const reply =
      state.aiCoach.lastSuggestedReply ||
      "Want to grab coffee in Indiranagar on Saturday around 5:30?";

    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === prev.activeThreadId ? { ...t, draftText: reply } : t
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
            eyebrow="AI WINGMAN"
            title="Private AI Coach"
            subtitle="This conversation is only visible to you."
            onBack={() => router.push("/chats")}
          />

          <div className="space-y-[16px]">
            {state.aiCoach.messages.map((msg) =>
              msg.sender === "me" ? (
                <div key={msg.id} className="flex justify-end">
                  <div
                    style={{
                      backgroundColor: "var(--ink)",
                      color: "var(--white)",
                      borderRadius: "var(--radius-card)",
                    }}
                    className="max-w-[85%] px-4 py-3 text-[0.9375rem] leading-[1.375rem]"
                  >
                    {msg.text}
                  </div>
                </div>
              ) : (
                <Card key={msg.id} variant="mist" className="space-y-[4px] border-0">
                  {msg.title && (
                    <p className="text-[1rem] font-semibold leading-[1.5rem]">
                      {msg.title}
                    </p>
                  )}
                  <p
                    className="text-[0.875rem] leading-[1.25rem]"
                    style={{ color: "var(--slate)" }}
                  >
                    {msg.text}
                  </p>
                </Card>
              )
            )}
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={handleUseInChat}>
            Use in chat
          </Button>
          <ComposerBar
            value={draft}
            onChange={setDraft}
            onSend={handleAsk}
            placeholder="Write a message..."
          />
        </div>
      </div>
    </FlowShellV2>
  );
}
