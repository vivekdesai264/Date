"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  Mic,
  MicOff,
  RotateCw,
  Volume2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Logo } from "@/components/v2/ui/Logo";
import { useV2State } from "@/hooks/useV2State";

export function VideoCallActiveScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();
  const [seconds, setSeconds] = useState(272); // 04:32 initial per PDF p36

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <FlowShellV2 dark>
      <div className="flex flex-1 flex-col justify-between gap-[20px]">
        {/* Top Call Header */}
        <header className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => router.push("/chats")}
              aria-label="Back to chat"
              style={{
                minWidth: "var(--touch-min)",
                minHeight: "var(--touch-min)",
                backgroundColor: "var(--ink-border)",
                color: "var(--white)",
              }}
              className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-85"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <p className="text-[0.9375rem] font-semibold leading-[1.25rem] text-white">
              {state.call.matchName} · {mins}:{secs}
            </p>

            <Logo height={22} inverted />
          </div>

          <div
            className="h-1 w-8 rounded-full"
            style={{ backgroundColor: "var(--sky-border)" }}
          />
        </header>

        {/* Video Canvas (Maya + Self-view PiP) */}
        <div
          style={{
            backgroundColor: "var(--id-frame-bg)",
            borderRadius: "var(--radius-sheet)",
          }}
          className="relative flex min-h-[340px] flex-1 items-center justify-center overflow-hidden p-6"
        >
          <div
            style={{
              backgroundColor: "var(--pink)",
              color: "var(--ink)",
            }}
            className="flex h-[108px] w-[108px] items-center justify-center rounded-full text-[2.25rem] font-semibold"
          >
            {state.call.matchInitial}
          </div>

          {/* Self-view PiP */}
          <div
            style={{
              backgroundColor: "var(--on-ink-muted)",
              color: "var(--ink)",
              borderRadius: "var(--radius-card)",
            }}
            className="absolute bottom-4 right-4 flex h-[104px] w-[88px] flex-col items-center justify-center gap-1 p-2"
          >
            <span className="text-[0.875rem] font-semibold leading-[1.25rem]">
              You
            </span>
            <span
              className="text-[0.75rem] leading-[1rem]"
              style={{ color: "var(--slate)" }}
            >
              {state.call.frontCamera ? "Front" : "Rear"}
            </span>
          </div>
        </div>

        {/* 4 Circular Call Controls + End Call */}
        <div className="space-y-[16px]">
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                aria-label={state.call.muted ? "Unmute" : "Mute"}
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    call: { ...prev.call, muted: !prev.call.muted },
                  }))
                }
                style={{
                  minWidth: "var(--touch-min)",
                  minHeight: "var(--touch-min)",
                  backgroundColor: state.call.muted
                    ? "var(--white)"
                    : "var(--ink-border)",
                  color: state.call.muted ? "var(--ink)" : "var(--white)",
                }}
                className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-90"
              >
                {state.call.muted ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>
              <span
                className="text-[0.75rem] leading-[1rem]"
                style={{ color: "var(--on-ink-muted)" }}
              >
                {state.call.muted ? "Muted" : "Mute"}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                aria-label="Flip camera"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    call: { ...prev.call, frontCamera: !prev.call.frontCamera },
                  }))
                }
                style={{
                  minWidth: "var(--touch-min)",
                  minHeight: "var(--touch-min)",
                  backgroundColor: "var(--ink-border)",
                  color: "var(--white)",
                }}
                className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-90"
              >
                <RotateCw className="h-5 w-5" />
              </button>
              <span
                className="text-[0.75rem] leading-[1rem]"
                style={{ color: "var(--on-ink-muted)" }}
              >
                Flip
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                aria-label="Toggle speaker"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    call: { ...prev.call, speakerOn: !prev.call.speakerOn },
                  }))
                }
                style={{
                  minWidth: "var(--touch-min)",
                  minHeight: "var(--touch-min)",
                  backgroundColor: state.call.speakerOn
                    ? "var(--white)"
                    : "var(--ink-border)",
                  color: state.call.speakerOn ? "var(--ink)" : "var(--white)",
                }}
                className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-90"
              >
                <Volume2 className="h-5 w-5" />
              </button>
              <span
                className="text-[0.75rem] leading-[1rem]"
                style={{ color: "var(--on-ink-muted)" }}
              >
                Speaker
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                aria-label="Report a concern"
                onClick={() => router.push("/chats/call/report")}
                style={{
                  minWidth: "var(--touch-min)",
                  minHeight: "var(--touch-min)",
                  backgroundColor: "var(--ink-border)",
                  color: "var(--white)",
                }}
                className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-90"
              >
                <AlertCircle className="h-5 w-5" />
              </button>
              <span
                className="text-[0.75rem] leading-[1rem]"
                style={{ color: "var(--on-ink-muted)" }}
              >
                Report
              </span>
            </div>
          </div>

          <Button
            variant="danger"
            onClick={() => router.push("/chats/call/ended")}
          >
            End call
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
