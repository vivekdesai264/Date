"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { ComposerBar } from "@/components/v2/ui/ComposerBar";
import { Logo } from "@/components/v2/ui/Logo";
import { useV2State } from "@/hooks/useV2State";

interface VanishMessage {
  id: string;
  sender: "them" | "me";
  text: string;
}

const INITIAL_MESSAGES: VanishMessage[] = [
  {
    id: "m1",
    sender: "them",
    text: "Want to surprise them with the plan?",
  },
  {
    id: "m2",
    sender: "me",
    text: "Yes, let’s keep it between us.",
  },
];

export function VanishChatScreen() {
  const router = useRouter();
  const { updateState } = useV2State();
  const [messages, setMessages] = useState<VanishMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("state");
    if (param === "expired") {
      setExpired(true);
    }
  }, []);

  const handleTurnOff = () => {
    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === prev.activeThreadId ? { ...t, vanishMode: false } : t
      ),
    }));
    router.push("/chats");
  };

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setExpired(false);
    setMessages((prev) => [
      ...prev,
      { id: `m-${Date.now()}`, sender: "me", text: trimmed },
    ]);
    setDraft("");
  };

  return (
    <FlowShellV2 dark>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[20px]">
          {/* Top Thread Header */}
          <header className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/chats")}
                  aria-label="Go back"
                  style={{
                    minWidth: "var(--touch-min)",
                    minHeight: "var(--touch-min)",
                    backgroundColor: "var(--ink-border)",
                    color: "var(--white)",
                  }}
                  className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <div
                  style={{
                    backgroundColor: "var(--pink)",
                    color: "var(--ink)",
                  }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[1rem] font-semibold"
                >
                  M
                </div>

                <div className="min-w-0">
                  <p className="truncate text-[1rem] font-semibold leading-[1.375rem] text-white">
                    Maya
                  </p>
                  <p
                    className="truncate text-[0.75rem] leading-[1rem]"
                    style={{ color: "var(--on-ink-muted)" }}
                  >
                    Online · Coffee &amp; live music
                  </p>
                </div>
              </div>

              <Logo height={22} inverted />
            </div>

            <div
              className="h-1 w-8 rounded-full"
              style={{ backgroundColor: "var(--accent-bar)" }}
            />
          </header>

          {/* Vanish Mode Banner */}
          <div
            style={{
              backgroundColor: "var(--ink-border)",
              borderRadius: "var(--radius-card)",
            }}
            className="flex items-center justify-between gap-4 px-4 py-2"
          >
            <span className="text-[0.875rem] font-semibold leading-[1.25rem] text-white">
              Vanish Mode is on
            </span>
            <button
              type="button"
              onClick={handleTurnOff}
              style={{
                minHeight: "var(--touch-min)",
                minWidth: "var(--touch-min)",
              }}
              className="shrink-0 cursor-pointer rounded-[8px] px-3 text-[0.875rem] font-semibold leading-[1.25rem] text-white hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)]"
            >
              Turn off
            </button>
          </div>

          {/* PDF Page 44: Messages expired state OR Active Vanish Thread (PDF p9/33) */}
          {expired ? (
            <div className="space-y-2 py-20 text-center">
              <p className="text-[1.125rem] font-semibold leading-[1.5rem] text-white">
                Messages expired
              </p>
              <p
                className="mx-auto max-w-[300px] text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--on-ink-muted)" }}
              >
                You can send a new disappearing message.
              </p>
            </div>
          ) : (
            <div className="space-y-[24px] pt-2">
              {messages.map((msg) =>
                msg.sender === "them" ? (
                  <div key={msg.id} className="flex justify-start">
                    <div
                      style={{
                        backgroundColor: "var(--ink-border)",
                        borderRadius: "var(--radius-card)",
                        color: "var(--white)",
                      }}
                      className="max-w-[85%] px-4 py-3 text-[0.9375rem] leading-[1.375rem]"
                    >
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  <p
                    key={msg.id}
                    className="text-center text-[0.9375rem] leading-[1.375rem] text-white"
                  >
                    {msg.text}
                  </p>
                )
              )}

              <div className="space-y-2 pt-2 text-center">
                <p
                  className="text-[0.875rem] font-semibold leading-[1.25rem]"
                  style={{ color: "var(--pink)" }}
                >
                  Screenshot detected
                </p>
                <p
                  className="mx-auto max-w-[300px] text-[0.8125rem] leading-[1.25rem]"
                  style={{ color: "var(--on-ink-muted)" }}
                >
                  Viewed messages disappear after you both leave or when the
                  timer expires.
                </p>
              </div>

              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setExpired(true)}
                  style={{
                    minHeight: "var(--touch-min)",
                    color: "var(--on-ink-muted)",
                    borderColor: "var(--ink-border)",
                  }}
                  className="cursor-pointer rounded-[8px] border px-4 text-[0.8125rem] font-semibold hover:underline"
                >
                  Simulate timer expiry
                </button>
              </div>
            </div>
          )}
        </div>

        <ComposerBar
          dark
          value={draft}
          onChange={setDraft}
          onSend={handleSend}
          placeholder="Write a message..."
        />
      </div>
    </FlowShellV2>
  );
}
