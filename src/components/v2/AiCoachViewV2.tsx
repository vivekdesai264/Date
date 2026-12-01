"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { writePendingChatDraftV2 } from "@/lib/v2/date2V2State";

interface CoachMessage {
  id: string;
  role: "user" | "coach";
  title?: string;
  body: string;
  suggestionText?: string;
}

const INITIAL_COACH_MESSAGES: CoachMessage[] = [
  {
    id: "c-1",
    role: "user",
    body: "How can I suggest a low-key first date?",
  },
  {
    id: "c-2",
    role: "coach",
    title: "Try a short, specific invite",
    body: "“Want to grab coffee in Indiranagar on Saturday around 5:30?”",
    suggestionText:
      "Want to grab coffee in Indiranagar on Saturday around 5:30?",
  },
];

export function AiCoachViewV2() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const convId = searchParams.get("convId") ?? "conv-maya";

  const [messages, setMessages] = useState<CoachMessage[]>(
    INITIAL_COACH_MESSAGES
  );
  const [draft, setDraft] = useState("");
  const [activeSuggestion, setActiveSuggestion] = useState(
    "Want to grab coffee in Indiranagar on Saturday around 5:30?"
  );

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;

    const userMsg: CoachMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      body: text,
    };

    const lower = text.toLowerCase();
    let suggestion =
      "“I found a cozy café in Indiranagar—want to grab a quick coffee this Saturday at 5:30?”";
    let cleanDraft =
      "I found a cozy café in Indiranagar—want to grab a quick coffee this Saturday at 5:30?";

    if (lower.includes("music") || lower.includes("gig")) {
      suggestion =
        "“There’s a small acoustic set on Saturday evening—want to grab coffee first and check it out?”";
      cleanDraft =
        "There’s a small acoustic set on Saturday evening—want to grab coffee first and check it out?";
    } else if (lower.includes("follow") || lower.includes("reply")) {
      suggestion =
        "“Coffee and live music sounds perfect. What kind of shows have you been enjoying lately?”";
      cleanDraft =
        "Coffee and live music sounds perfect. What kind of shows have you been enjoying lately?";
    }

    const coachMsg: CoachMessage = {
      id: `a-${Date.now() + 1}`,
      role: "coach",
      title: "Here’s a natural option",
      body: suggestion,
      suggestionText: cleanDraft,
    };

    setMessages((prev) => [...prev, userMsg, coachMsg]);
    setActiveSuggestion(cleanDraft);
    setDraft("");
  };

  const handleUseInChat = () => {
    writePendingChatDraftV2({
      conversationId: convId,
      text: activeSuggestion,
    });
    router.push(`/chats?id=${encodeURIComponent(convId)}`);
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="chats"
        eyebrow="AI WINGMAN"
        title="Private AI Coach"
        subtitle="This conversation is only visible to you."
        backHref={`/chats?id=${encodeURIComponent(convId)}`}
      >
        <div className="mx-auto flex max-w-lg flex-col justify-between gap-6">
          <div className="space-y-4">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-[18px] bg-[#4F39CE] px-4 py-3 text-sm font-medium text-white">
                    {m.body}
                  </div>
                </div>
              ) : (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (m.suggestionText) {
                      setActiveSuggestion(m.suggestionText);
                    }
                  }}
                  className={`w-full rounded-[16px] p-5 text-left transition-all ${
                    m.suggestionText === activeSuggestion
                      ? "border border-[#4F39CE] bg-[#C6A0FF]/30"
                      : "border border-transparent bg-[#C6A0FF]/20 hover:bg-[#C6A0FF]/25"
                  }`}
                >
                  {m.title && (
                    <p className="text-sm font-semibold text-[#1C2134]">
                      {m.title}
                    </p>
                  )}
                  <p className="mt-1 text-sm leading-relaxed text-[#505A78]">
                    {m.body}
                  </p>
                </button>
              )
            )}
          </div>

          <div className="space-y-3 pt-4">
            <button
              type="button"
              onClick={handleUseInChat}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
            >
              Use in chat
            </button>

            <form
              onSubmit={handleAsk}
              className="flex items-center gap-2 rounded-[16px] border border-[#B8DDF0] bg-white p-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message…"
                className="min-h-[44px] flex-1 bg-transparent px-3 text-sm text-[#1C2134] placeholder:text-[#6B6D80] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send to Private AI Coach"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#4F39CE] text-white hover:bg-[#3F2CB5]"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
