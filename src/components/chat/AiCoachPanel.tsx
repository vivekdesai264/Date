"use client";

import React, { useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { aiService } from "@/services/ai/aiService";

interface CoachMessage {
  id: string;
  role: "user" | "coach";
  title?: string;
  body: string;
  suggestionText?: string;
}

interface AiCoachPanelProps {
  conversationId: string;
  partnerId: string;
  partnerName: string;
  partnerInterests: string[];
  lastPartnerMessage?: string;
  onInsertReply: (text: string) => void;
  onBackToTools: () => void;
}

/**
 * Private AI Coach panel rendered strictly inside the Chat Tools workflow.
 * Suggestions stay private until the user inserts and sends one.
 */
export function AiCoachPanel({
  conversationId,
  partnerId,
  partnerName,
  partnerInterests,
  lastPartnerMessage,
  onInsertReply,
  onBackToTools,
}: AiCoachPanelProps) {
  const [selectedPreset, setSelectedPreset] = useState<"icebreaker" | "reply">(
    "reply"
  );
  const [mode, setMode] = useState<"suggestions" | "coach">("suggestions");
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      id: "coach-init-1",
      role: "user",
      body: `How can I suggest a low-key first date with ${partnerName}?`,
    },
    {
      id: "coach-init-2",
      role: "coach",
      title: "Try a short, specific invite",
      body: "“Want to grab coffee in Indiranagar on Saturday around 5:30?”",
      suggestionText:
        "Want to grab coffee in Indiranagar on Saturday around 5:30?",
    },
  ]);
  const [promptDraft, setPromptDraft] = useState("");
  const [activeSuggestion, setActiveSuggestion] = useState(
    "Coffee and live music sounds perfect."
  );
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);

  const icebreakerText = partnerInterests[0]
    ? `What’s your favorite ${partnerInterests[0].toLowerCase()} spot around here?`
    : "What’s your go-to coffee order?";
  const replyText = lastPartnerMessage
    ? "Coffee and live music sounds perfect. Want to pick a spot for Saturday?"
    : "Coffee and live music sounds perfect.";

  const handleAskCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = promptDraft.trim();
    if (!text || loadingSuggestion) return;

    const userMsg: CoachMessage = {
      id: `coach-u-${Date.now()}`,
      role: "user",
      body: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setPromptDraft("");
    setLoadingSuggestion(true);

    try {
      const response = await aiService.suggestChat({
        conversationId,
        mode: "replies",
        matchProfile: {
          id: partnerId,
          name: partnerName,
          interests: partnerInterests,
        },
        recentMessages: lastPartnerMessage
          ? [
              { sender: "match", content: lastPartnerMessage },
              { sender: "me", content: text },
            ]
          : [{ sender: "me", content: text }],
      });
      const firstReply =
        response.suggestions[0]?.text ??
        "I found a cozy café in Indiranagar—want to grab a quick coffee this Saturday at 5:30?";

      const coachMsg: CoachMessage = {
        id: `coach-a-${Date.now() + 1}`,
        role: "coach",
        title: "Private AI Coach suggestion",
        body: `“${firstReply}”`,
        suggestionText: firstReply,
      };
      setMessages((prev) => [...prev, coachMsg]);
      setActiveSuggestion(firstReply);
    } catch {
      const fallback =
        "Want to grab a relaxed coffee this weekend and swap music picks?";
      setMessages((prev) => [
        ...prev,
        {
          id: `coach-f-${Date.now() + 1}`,
          role: "coach",
          title: "Here’s a natural option",
          body: `“${fallback}”`,
          suggestionText: fallback,
        },
      ]);
      setActiveSuggestion(fallback);
    } finally {
      setLoadingSuggestion(false);
    }
  };

  if (mode === "coach") {
    return (
      <div className="space-y-4 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
              AI COACH · PRIVATE
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
              AI Coach
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Only visible to you. Pick any suggestion to insert into chat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMode("suggestions")}
            className="min-h-[40px] rounded-[10px] px-2.5 text-xs font-semibold text-[var(--blue)] hover:bg-[var(--sage)]"
          >
            Quick picks
          </button>
        </div>

        <div className="max-h-[260px] space-y-3 overflow-y-auto pr-1">
          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-[16px] bg-[var(--blue)] px-3.5 py-2.5 text-sm text-white">
                  {m.body}
                </div>
              </div>
            ) : (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (m.suggestionText) setActiveSuggestion(m.suggestionText);
                }}
                className={`w-full rounded-[16px] p-3.5 text-left transition-all ${
                  activeSuggestion === m.suggestionText
                    ? "border border-[var(--blue)] bg-[var(--lime-soft)]"
                    : "border border-[var(--line)] bg-[var(--sage)] hover:bg-[var(--sage)]"
                }`}
              >
                {m.title && (
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    {m.title}
                  </p>
                )}
                <p className="mt-1 text-sm text-[var(--muted)]">{m.body}</p>
              </button>
            )
          )}
        </div>

        <form
          onSubmit={(e) => void handleAskCoach(e)}
          className="flex items-center gap-2 rounded-[14px] border border-[var(--line)] bg-white p-1.5"
        >
          <input
            type="text"
            value={promptDraft}
            onChange={(e) => setPromptDraft(e.target.value)}
            placeholder="Ask AI Coach for a reply idea..."
            className="min-h-[44px] flex-1 bg-transparent px-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loadingSuggestion}
            aria-label="Ask AI Coach"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)] disabled:opacity-50"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onInsertReply(activeSuggestion)}
            className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-5 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)]"
          >
            Use selected reply in chat
          </button>
          <button
            type="button"
            onClick={onBackToTools}
            className="v2-btn-secondary w-full"
          >
            Back to Tools
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI COACH</span>
          </p>
          <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
            AI Coach
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Suggestions are private until you send one.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setSelectedPreset("icebreaker")}
          className={`w-full rounded-[16px] p-4 text-left transition-all ${
            selectedPreset === "icebreaker"
              ? "border border-[var(--blue)] bg-[var(--lime-soft)]"
              : "bg-[var(--lime-soft)] hover:bg-[var(--lime-soft)]"
          }`}
        >
          <p className="text-xs font-semibold text-[var(--ink)]">Icebreaker</p>
          <p className="mt-1 text-sm text-[var(--muted)]">“{icebreakerText}”</p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedPreset("reply")}
          className={`w-full rounded-[16px] p-4 text-left transition-all ${
            selectedPreset === "reply"
              ? "border border-[var(--blue)] bg-[var(--lime-soft)]"
              : "bg-[var(--lime-soft)] hover:bg-[var(--lime-soft)]"
          }`}
        >
          <p className="text-xs font-semibold text-[var(--ink)]">
            Reply suggestion
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">“{replyText}”</p>
        </button>
      </div>

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() =>
            onInsertReply(
              selectedPreset === "icebreaker" ? icebreakerText : replyText
            )
          }
          className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-5 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)]"
        >
          Insert selected reply
        </button>

        <button
          type="button"
          onClick={() => setMode("coach")}
          className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] border border-[var(--line)] bg-[var(--sage)] px-5 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
        >
          Ask AI Coach for custom advice
        </button>

        <button
          type="button"
          onClick={onBackToTools}
          className="v2-btn-secondary w-full"
        >
          Back to Tools
        </button>
      </div>
    </div>
  );
}
