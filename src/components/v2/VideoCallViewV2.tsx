"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronRight,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  addSafetyReportV2,
  type SafetyReportV2,
} from "@/lib/v2/date2V2State";

type VideoCallStage =
  | "requested"
  | "incoming"
  | "active"
  | "ended"
  | "declined"
  | "report";

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function VideoCallViewV2() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const convId = searchParams.get("convId") ?? "conv-maya";
  const partnerName = searchParams.get("name") ?? "Maya";
  const partnerInitial = partnerName.slice(0, 1).toUpperCase();
  const initialStage =
    (searchParams.get("stage") as VideoCallStage) ?? "requested";

  const [stage, setStage] = useState<VideoCallStage>(initialStage);
  const [elapsedSec, setElapsedSec] = useState(272); // 04:32 start or 0
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [flipped, setFlipped] = useState(false);

  const [reportCategory, setReportCategory] =
    useState<SafetyReportV2["category"]>("Harassment");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const selfVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setStage(initialStage);
    if (initialStage === "active") {
      setElapsedSec(0);
    }
  }, [initialStage]);

  // Active call timer + optional real webcam self-view
  useEffect(() => {
    if (stage !== "active") {
      if (streamRef.current) {
        for (const t of streamRef.current.getTracks()) t.stop();
        streamRef.current = null;
      }
      return;
    }

    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((stream) => {
          streamRef.current = stream;
          if (selfVideoRef.current) {
            selfVideoRef.current.srcObject = stream;
            void selfVideoRef.current.play();
          }
        })
        .catch(() => {
          // Graceful fallback PIP card when camera permission is unavailable
        });
    }

    return () => {
      clearInterval(interval);
      if (streamRef.current) {
        for (const t of streamRef.current.getTracks()) t.stop();
        streamRef.current = null;
      }
    };
  }, [stage]);

  const returnToChat = () => {
    router.push(`/chats?id=${encodeURIComponent(convId)}`);
  };

  // Page 42: Report a concern
  if (stage === "report") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="VIDEO CALL SAFETY"
          title={reportSubmitted ? "Report submitted" : "Report a concern"}
          subtitle={
            reportSubmitted
              ? `Thank you for letting us know. Our safety team will review your report about ${partnerName}.`
              : `Tell us what happened with ${partnerName}.`
          }
          onBack={() => setStage("ended")}
        >
          {reportSubmitted ? (
            <div className="mx-auto max-w-lg space-y-6">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#C6A0FF]/30 text-[#4F39CE]">
                <Check className="h-8 w-8" />
              </div>
              <button
                type="button"
                onClick={returnToChat}
                className="v2-btn-primary w-full"
              >
                Back to chat
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-lg space-y-5">
              <div className="space-y-3" role="radiogroup">
                {(
                  [
                    {
                      value: "Harassment",
                      desc: "Abusive or threatening behaviour",
                    },
                    {
                      value: "Inappropriate content",
                      desc: "Unwanted explicit or disturbing material",
                    },
                    {
                      value: "Other",
                      desc: "A different concern",
                    },
                  ] as const
                ).map((item) => {
                  const selected = reportCategory === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setReportCategory(item.value)}
                      className={`flex min-h-[68px] w-full items-center justify-between rounded-[16px] border px-5 py-3.5 text-left transition-all ${
                        selected
                          ? "border-[#C6A0FF] bg-[#C6A0FF]/25"
                          : "border-[#B8DDF0] bg-white hover:bg-[#E8F4F8]"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1C2134]">
                          {item.value}
                        </p>
                        <p className="mt-0.5 text-xs text-[#505A78]">
                          {item.desc}
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                          selected
                            ? "border-[#4F39CE] bg-[#4F39CE]"
                            : "border-[#505A78] bg-white"
                        }`}
                      >
                        {selected && (
                          <span className="h-2 w-2 rounded-full bg-white" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <textarea
                rows={4}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Add details (optional)"
                className="w-full rounded-[16px] border border-[#B8DDF0] bg-white p-4 text-sm text-[#1C2134] placeholder:text-[#6B6D80] focus:border-[#1C2134] focus:outline-none"
              />

              <button
                type="button"
                onClick={() => {
                  addSafetyReportV2({
                    id: `rep-${Date.now()}`,
                    partnerName,
                    category: reportCategory,
                    details: reportDetails.trim(),
                    createdAt: new Date().toISOString(),
                  });
                  setReportSubmitted(true);
                }}
                className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
              >
                Submit report
              </button>
            </div>
          )}
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 36: Active Video Call (Dark Ink Canvas)
  if (stage === "active") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          darkSurface={true}
          eyebrow="VIDEO CALL"
          onBack={() => setStage("ended")}
          rightSlot={
            <span className="text-sm font-semibold text-white">
              {partnerName} · {formatTimer(elapsedSec)}
            </span>
          }
        >
          <div className="mx-auto max-w-lg space-y-6">
            <div className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-[24px] border border-[#2A304A] bg-[#3E354D] sm:aspect-[4/3]">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#EE78A4] text-4xl font-semibold text-[#1C2134]">
                {partnerInitial}
              </div>

              {/* Self PIP */}
              <div className="absolute bottom-4 right-4 flex h-28 w-24 items-center justify-center overflow-hidden rounded-[16px] border border-white/25 bg-[#CFCAD8] text-sm font-semibold text-[#1C2134] shadow-md">
                <video
                  ref={selfVideoRef}
                  playsInline
                  muted
                  className={`absolute inset-0 h-full w-full object-cover ${
                    flipped ? "scale-x-[-1]" : ""
                  }`}
                />
                <span className="relative z-10 rounded-[6px] bg-white/75 px-2 py-0.5 text-xs font-semibold text-[#1C2134]">
                  You
                </span>
              </div>
            </div>

            {/* 4 Controls: Mute, Flip, Speaker, Report */}
            <div className="grid grid-cols-4 gap-3 text-center">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full ${
                    muted ? "bg-[#EE78A4] text-[#1C2134]" : "bg-[#2A304A] text-white"
                  }`}
                >
                  {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </span>
                <span className="text-xs text-[#E8EAFO]">
                  {muted ? "Unmute" : "Mute"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2A304A] text-white">
                  <RefreshCw className="h-5 w-5" />
                </span>
                <span className="text-xs text-[#E8EAFO]">Flip</span>
              </button>

              <button
                type="button"
                onClick={() => setSpeakerOn((s) => !s)}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full ${
                    speakerOn
                      ? "bg-[#2A304A] text-white"
                      : "bg-[#2A304A]/60 text-[#E8EAFO]"
                  }`}
                >
                  {speakerOn ? (
                    <Volume2 className="h-5 w-5" />
                  ) : (
                    <VolumeX className="h-5 w-5" />
                  )}
                </span>
                <span className="text-xs text-[#E8EAFO]">Speaker</span>
              </button>

              <button
                type="button"
                onClick={() => setStage("report")}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2A304A] text-white hover:bg-[#EE78A4] hover:text-[#1C2134]">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <span className="text-xs text-[#E8EAFO]">Report</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStage("ended")}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#C93B54] px-6 text-sm font-semibold text-white hover:bg-[#B23047]"
            >
              <PhoneOff className="h-4 w-4" />
              <span>End call</span>
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 37: Call ended
  if (stage === "ended") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="VIDEO CALL"
          title="Call ended"
          subtitle="You can return to your conversation."
          onBack={returnToChat}
        >
          <div className="mx-auto max-w-lg space-y-6">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#C6A0FF]/30 text-[#4F39CE]">
              <Check className="h-8 w-8" />
            </div>

            <button
              type="button"
              onClick={() => setStage("report")}
              className="flex min-h-[72px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-5 py-4 text-left hover:bg-[#E8F4F8]"
            >
              <div>
                <p className="text-sm font-semibold text-[#1C2134]">
                  Report a concern
                </p>
                <p className="mt-0.5 text-xs text-[#505A78]">
                  Tell us what happened during the call.
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-[#4F39CE]" />
            </button>

            <button
              type="button"
              onClick={returnToChat}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
            >
              Back to chat
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 59: Call didn't connect
  if (stage === "declined") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="VIDEO CALL"
          title="Call didn’t connect"
          subtitle={`${partnerName} declined the request.`}
          onBack={returnToChat}
        >
          <div className="mx-auto max-w-lg space-y-6">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#EE78A4]/85 text-3xl font-semibold text-[#1C2134]">
              {partnerInitial}
            </div>

            <div className="rounded-[16px] bg-[#C6A0FF]/25 p-5">
              <p className="text-sm font-semibold text-[#1C2134]">
                Keep the conversation going
              </p>
              <p className="mt-1 text-xs text-[#505A78]">
                You can still send {partnerName} a message.
              </p>
            </div>

            <button
              type="button"
              onClick={returnToChat}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
            >
              Back to chat
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 35: Incoming Video Call Request
  if (stage === "incoming") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="VIDEO CALL REQUEST"
          title={`${partnerName} wants to call`}
          subtitle="Your camera and mic stay off until you accept."
          onBack={returnToChat}
        >
          <div className="mx-auto max-w-lg space-y-6">
            <div className="flex justify-center py-8">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EE78A4]/85 text-3xl font-semibold text-[#1C2134]">
                {partnerInitial}
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setElapsedSec(0);
                  setStage("active");
                }}
                className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
              >
                Accept video call
              </button>
              <button
                type="button"
                onClick={() => setStage("declined")}
                className="v2-btn-secondary w-full"
              >
                Decline
              </button>
            </div>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 34: Outgoing Video Call Requested
  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="chats"
        eyebrow={`CONVERSATION WITH ${partnerName.toUpperCase()}`}
        title="Video call requested"
        subtitle={`The call connects once ${partnerName} accepts.`}
        onBack={returnToChat}
      >
        <div className="mx-auto max-w-lg space-y-6">
          <div className="flex flex-col items-center justify-center gap-4 py-8">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EE78A4]/85 text-3xl font-semibold text-[#1C2134]">
              {partnerInitial}
            </div>
            <p className="text-base font-semibold text-[#1C2134]">
              Waiting for {partnerName}…
            </p>
          </div>

          <div className="rounded-[16px] border border-[#B8DDF0] bg-white p-4">
            <p className="text-xs font-semibold text-[#505A78]">
              Preview response
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setElapsedSec(0);
                  setStage("active");
                }}
                className="v2-btn-primary flex-1 text-xs"
              >
                Connect call
              </button>
              <button
                type="button"
                onClick={() => setStage("declined")}
                className="v2-btn-secondary flex-1 text-xs"
              >
                Simulate decline
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={returnToChat}
            className="v2-btn-secondary w-full"
          >
            Cancel request
          </button>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
