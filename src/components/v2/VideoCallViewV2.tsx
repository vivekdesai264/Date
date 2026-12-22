"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CameraOff,
  Check,
  ChevronRight,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  ShieldCheck,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import {
  addSafetyReportV2,
  type SafetyReportV2,
} from "@/lib/v2/date2V2State";
import { chatService, type ChatConversation } from "@/services/chat/chatService";

type VideoCallStage =
  | "lobby"
  | "requested"
  | "incoming"
  | "active"
  | "ended"
  | "declined"
  | "report";

const VALID_STAGES = new Set<VideoCallStage>([
  "lobby",
  "requested",
  "incoming",
  "active",
  "ended",
  "declined",
  "report",
]);

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export function VideoCallViewV2() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramConvId = searchParams.get("convId");
  const paramName = searchParams.get("name");
  const rawStage = searchParams.get("stage");

  const initialStage: VideoCallStage =
    rawStage && VALID_STAGES.has(rawStage as VideoCallStage)
      ? (rawStage as VideoCallStage)
      : "lobby";

  const [stage, setStage] = useState<VideoCallStage>(initialStage);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(!paramName);
  const [matchesError, setMatchesError] = useState<string | null>(null);
  const [selfPhotoUrl, setSelfPhotoUrl] = useState<string | undefined>(
    undefined
  );

  // Lobby pre-check toggles (no getUserMedia until user taps!)
  const [micEnabled, setMicEnabled] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Active call state
  const [elapsedSec, setElapsedSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [flipped, setFlipped] = useState(false);

  // Report state
  const [reportCategory, setReportCategory] =
    useState<SafetyReportV2["category"]>("Harassment");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitted, setReportSubmitted] = useState(false);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const selfVideoRef = useRef<HTMLVideoElement | null>(null);
  const lobbyStreamRef = useRef<MediaStream | null>(null);
  const activeStreamRef = useRef<MediaStream | null>(null);

  const stopLobbyStream = useCallback(() => {
    stopMediaStream(lobbyStreamRef.current);
    lobbyStreamRef.current = null;
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
  }, []);

  const stopActiveStream = useCallback(() => {
    stopMediaStream(activeStreamRef.current);
    activeStreamRef.current = null;
    if (selfVideoRef.current) {
      selfVideoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    const saved = readSavedProfilePhotos();
    setSelfPhotoUrl(saved[0] ?? undefined);
  }, []);

  useEffect(() => {
    setStage(initialStage);
    if (initialStage === "active") {
      setElapsedSec(0);
    }
  }, [initialStage]);

  const loadMatches = useCallback((signal?: AbortSignal) => {
    setLoadingMatches(true);
    setMatchesError(null);
    chatService
      .getConversations(signal)
      .then((res) => {
        setConversations(res.conversations ?? []);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setMatchesError("Unable to load matches right now.");
      })
      .finally(() => {
        setLoadingMatches(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadMatches(controller.signal);
    return () => controller.abort();
  }, [loadMatches]);

  // Ensure all media tracks stop when leaving lobby or unmounting
  useEffect(() => {
    if (stage !== "lobby") {
      stopLobbyStream();
    }
  }, [stage, stopLobbyStream]);

  useEffect(() => {
    return () => {
      stopLobbyStream();
      stopActiveStream();
    };
  }, [stopLobbyStream, stopActiveStream]);

  // Active call timer & optional camera stream (only when active)
  useEffect(() => {
    if (stage !== "active") {
      stopActiveStream();
      return;
    }

    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    if (
      cameraEnabled &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((stream) => {
          activeStreamRef.current = stream;
          if (selfVideoRef.current) {
            selfVideoRef.current.srcObject = stream;
            void selfVideoRef.current.play();
          }
        })
        .catch(() => {
          setMediaError(
            "Camera access was denied. You can continue with audio only."
          );
        });
    }

    return () => {
      clearInterval(interval);
      stopActiveStream();
    };
  }, [stage, cameraEnabled, stopActiveStream]);

  const matchedConv = paramConvId
    ? conversations.find((c) => c.id === paramConvId) ?? conversations[0] ?? null
    : conversations[0] ?? null;

  const hasMatch = Boolean(paramName || matchedConv);
  const convId = paramConvId ?? matchedConv?.id ?? "";
  const partnerName = paramName ?? matchedConv?.participant.name ?? "Match";
  const partnerAge = matchedConv?.participant.age;
  const partnerPhoto = matchedConv?.participant.photoUrl;
  const partnerInitial = partnerName.slice(0, 1).toUpperCase();

  const handleToggleLobbyMedia = async (kind: "mic" | "camera") => {
    setMediaError(null);
    const nextMic = kind === "mic" ? !micEnabled : micEnabled;
    const nextCam = kind === "camera" ? !cameraEnabled : cameraEnabled;

    if (!nextMic && !nextCam) {
      stopLobbyStream();
      setMicEnabled(false);
      setCameraEnabled(false);
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setMediaError(
        "Camera and microphone access is not available in this browser."
      );
      return;
    }

    try {
      stopLobbyStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: nextMic,
        video: nextCam,
      });
      lobbyStreamRef.current = stream;
      if (nextCam && previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
        void previewVideoRef.current.play();
      }
      setMicEnabled(nextMic);
      setCameraEnabled(nextCam);
      if (kind === "mic") {
        setMuted(!nextMic);
      }
    } catch {
      stopLobbyStream();
      setMicEnabled(false);
      setCameraEnabled(false);
      setMediaError(
        "Access was denied or no device was found. Check your browser permissions and try again."
      );
    }
  };

  const returnToChat = () => {
    stopLobbyStream();
    stopActiveStream();
    if (convId) {
      router.push(`/chats?id=${encodeURIComponent(convId)}`);
    } else {
      router.push("/chats");
    }
  };

  // Page 42: Report a concern
  if (stage === "report") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="video-call"
          topBarTitle="Video call"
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
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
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
                          ? "border-[var(--d2-ink)] bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]"
                          : "border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold">{item.value}</p>
                        <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                          {item.desc}
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                          selected
                            ? "border-[var(--d2-blue)] bg-[var(--d2-blue)]"
                            : "border-[var(--d2-muted)] bg-[var(--d2-card)]"
                        }`}
                      >
                        {selected && (
                          <span className="h-2 w-2 rounded-full bg-[var(--d2-card)]" />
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
                className="w-full rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 text-sm text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:border-[var(--d2-ink)] focus:outline-none"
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
                className="v2-btn-primary w-full"
              >
                Submit report
              </button>
            </div>
          )}
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 36: Active Video Call
  if (stage === "active") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="video-call"
          topBarTitle="Video call"
          eyebrow="VIDEO CALL"
          title={`On call with ${partnerName}`}
          subtitle="Encrypted video call · You can leave at any time."
          onBack={() => setStage("ended")}
          headerRightSlot={
            <span className="inline-flex items-center rounded-full bg-[var(--d2-pale-lime)] px-3 py-1 text-xs font-bold tabular-nums text-[var(--d2-pale-lime-ink)]">
              {formatTimer(elapsedSec)}
            </span>
          }
        >
          <div className="mx-auto max-w-2xl space-y-5">
            {mediaError && (
              <div
                role="alert"
                className="rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-warning-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--d2-warning)]"
              >
                {mediaError}
              </div>
            )}

            <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[22px] bg-[var(--d2-dark-surface)] text-[var(--d2-on-dark)]">
              {partnerPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={partnerPhoto}
                  alt={partnerName}
                  className="h-24 w-24 rounded-full border-2 border-[var(--d2-lime)] object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--d2-lime)] text-3xl font-bold text-[var(--d2-ink-on-lime)]">
                  {partnerInitial}
                </div>
              )}

              {/* Self PIP */}
              <div className="absolute bottom-4 right-4 flex h-28 w-24 items-center justify-center overflow-hidden rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-xs font-semibold text-[var(--d2-ink)]">
                <video
                  ref={selfVideoRef}
                  playsInline
                  muted
                  className={`absolute inset-0 h-full w-full object-cover ${
                    flipped ? "scale-x-[-1]" : ""
                  }`}
                />
                <span className="relative z-10 rounded-[6px] bg-[var(--d2-card)] px-2 py-0.5 text-[11px] font-semibold text-[var(--d2-ink)]">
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
                  className={`flex h-12 w-12 items-center justify-center rounded-full border border-[var(--d2-hairline)] ${
                    muted
                      ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                      : "bg-[var(--d2-card)] text-[var(--d2-ink)]"
                  }`}
                >
                  {muted ? (
                    <MicOff className="h-5 w-5" />
                  ) : (
                    <Mic className="h-5 w-5" />
                  )}
                </span>
                <span className="text-xs font-medium text-[var(--d2-muted)]">
                  {muted ? "Unmute" : "Mute"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)]">
                  <RefreshCw className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-[var(--d2-muted)]">
                  Flip
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSpeakerOn((s) => !s)}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full border border-[var(--d2-hairline)] ${
                    speakerOn
                      ? "bg-[var(--d2-card)] text-[var(--d2-ink)]"
                      : "bg-[var(--d2-muted-fill)] text-[var(--d2-muted)]"
                  }`}
                >
                  {speakerOn ? (
                    <Volume2 className="h-5 w-5" />
                  ) : (
                    <VolumeX className="h-5 w-5" />
                  )}
                </span>
                <span className="text-xs font-medium text-[var(--d2-muted)]">
                  Speaker
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStage("report")}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-danger)] hover:bg-[var(--d2-danger-soft)]">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-[var(--d2-muted)]">
                  Report
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setStage("ended")}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-danger)] px-6 text-sm font-semibold text-[var(--d2-on-dark)] hover:opacity-90"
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
          activeNav="video-call"
          topBarTitle="Video call"
          eyebrow="VIDEO CALL"
          title="Call ended"
          subtitle="You can return to your conversation."
          onBack={returnToChat}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
              <Check className="h-7 w-7" />
            </div>

            <button
              type="button"
              onClick={() => setStage("report")}
              className="flex min-h-[68px] w-full items-center justify-between rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-5 py-4 text-left hover:bg-[var(--d2-muted-fill)]"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--d2-ink)]">
                  Report a concern
                </p>
                <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                  Tell us what happened during the call.
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-[var(--d2-blue)]" />
            </button>

            <button
              type="button"
              onClick={returnToChat}
              className="v2-btn-primary w-full"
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
          activeNav="video-call"
          topBarTitle="Video call"
          eyebrow="VIDEO CALL"
          title="Call didn’t connect"
          subtitle={`${partnerName} declined the request.`}
          onBack={returnToChat}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-3xl font-semibold text-[var(--d2-ink)]">
              {partnerInitial}
            </div>

            <div className="rounded-[16px] bg-[var(--d2-pale-lime)] p-5">
              <p className="text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
                Keep the conversation going
              </p>
              <p className="mt-1 text-xs text-[var(--d2-pale-lime-muted)]">
                You can still send {partnerName} a message.
              </p>
            </div>

            <button
              type="button"
              onClick={returnToChat}
              className="v2-btn-primary w-full"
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
          activeNav="video-call"
          topBarTitle="Video call"
          eyebrow="VIDEO CALL REQUEST"
          title={`${partnerName} wants to call`}
          subtitle="Your camera and mic stay off until you accept."
          onBack={returnToChat}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="flex justify-center py-6">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-3xl font-semibold text-[var(--d2-ink)]">
                {partnerInitial}
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setElapsedSec(0);
                  setStage("active");
                }}
                className="v2-btn-primary w-full"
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
  if (stage === "requested") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="video-call"
          topBarTitle="Video call"
          eyebrow={`CONVERSATION WITH ${partnerName.toUpperCase()}`}
          title="Video call requested"
          subtitle={`The call connects once ${partnerName} accepts.`}
          onBack={() => setStage("lobby")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="flex flex-col items-center justify-center gap-4 py-6">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-3xl font-semibold text-[var(--d2-ink)]">
                {partnerInitial}
              </div>
              <p className="text-base font-semibold text-[var(--d2-ink)]">
                Waiting for {partnerName}…
              </p>
            </div>

            <div className="rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4">
              <p className="text-xs font-semibold text-[var(--d2-muted)]">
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
              onClick={() => setStage("lobby")}
              className="v2-btn-secondary w-full"
            >
              Cancel request
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Default Pre-Call Lobby (no ?stage= param; no camera/mic request until user taps)
  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="video-call"
        topBarTitle="Video call"
        eyebrow="KEEP IN TOUCH"
        title="Video call"
        subtitle={
          hasMatch
            ? `Get ready for a face-to-face chat with ${partnerName}.`
            : "Check your camera and microphone before calling a match."
        }
      >
        <div className="space-y-4">
          {matchesError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-danger)]">
              <span>{matchesError}</span>
              <button
                type="button"
                onClick={() => loadMatches()}
                className="underline"
              >
                Retry
              </button>
            </div>
          )}

          {mediaError && (
            <div
              role="alert"
              className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-danger)]"
            >
              {mediaError}
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            {/* Dark Video Preview Card (#22251E) + Mic/Camera Controls */}
            <div className="min-w-0 overflow-hidden rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] lg:col-span-8">
              <div className="relative flex aspect-[16/10] w-full flex-col items-center justify-center overflow-hidden bg-[var(--d2-dark-surface)] text-[var(--d2-on-dark)]">
                {cameraEnabled ? (
                  <video
                    ref={previewVideoRef}
                    playsInline
                    muted
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 p-6 text-center">
                    {selfPhotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selfPhotoUrl}
                        alt="Your avatar"
                        className="h-16 w-16 rounded-full border-2 border-[var(--d2-lime)] object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--d2-lime)] text-xl font-bold text-[var(--d2-ink-on-lime)]">
                        Y
                      </div>
                    )}
                    <p className="text-sm font-semibold text-[var(--d2-on-dark)]">
                      Your camera is off
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 py-3.5">
                <button
                  type="button"
                  aria-pressed={micEnabled}
                  onClick={() => void handleToggleLobbyMedia("mic")}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-[10px] border px-4 text-xs font-semibold transition-colors ${
                    micEnabled
                      ? "border-[var(--d2-ink)] bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                      : "border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)] hover:opacity-90"
                  }`}
                >
                  {micEnabled ? (
                    <Mic className="h-4 w-4" />
                  ) : (
                    <MicOff className="h-4 w-4" />
                  )}
                  <span>{micEnabled ? "Microphone on" : "Microphone"}</span>
                </button>

                <button
                  type="button"
                  aria-pressed={cameraEnabled}
                  onClick={() => void handleToggleLobbyMedia("camera")}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-[10px] border px-4 text-xs font-semibold transition-colors ${
                    cameraEnabled
                      ? "border-[var(--d2-ink)] bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                      : "border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)] hover:opacity-90"
                  }`}
                >
                  {cameraEnabled ? (
                    <Camera className="h-4 w-4" />
                  ) : (
                    <CameraOff className="h-4 w-4" />
                  )}
                  <span>{cameraEnabled ? "Camera on" : "Camera"}</span>
                </button>
              </div>
            </div>

            {/* Match Panel Beside Preview */}
            <div className="min-w-0 space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 lg:col-span-4">
              {loadingMatches ? (
                <p className="text-sm font-medium text-[var(--d2-muted)]">
                  Loading match details...
                </p>
              ) : !hasMatch ? (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[var(--d2-ink)]">
                    No match selected yet
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--d2-muted)]">
                    Match with someone in Explore or Home to start a mutual
                    video call.
                  </p>
                  <Link href="/explore" className="v2-btn-primary w-full">
                    Explore profiles
                  </Link>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    {partnerPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={partnerPhoto}
                        alt={partnerName}
                        className="h-12 w-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-base font-bold text-[var(--d2-ink)]">
                        {partnerInitial}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-[var(--d2-ink)]">
                        {partnerName}
                        {partnerAge ? `, ${partnerAge}` : ""}
                      </h2>
                      <p className="text-xs text-[var(--d2-muted)]">
                        Your match
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-[var(--d2-hairline)] pt-3">
                    <h3 className="text-sm font-bold text-[var(--d2-ink)]">
                      Before you call
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--d2-muted)]">
                      Check your microphone and camera before starting the call.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      stopLobbyStream();
                      setStage("requested");
                    }}
                    className="v2-btn-primary w-full"
                  >
                    <Video className="h-4 w-4" />
                    <span>Start video call</span>
                  </button>

                  <div className="flex items-center gap-2 rounded-[12px] bg-[var(--d2-pale-lime)] px-3.5 py-2.5 text-xs font-medium text-[var(--d2-pale-lime-ink)]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
                    <span>You can leave the call at any time.</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
