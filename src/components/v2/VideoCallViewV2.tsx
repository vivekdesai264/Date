"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  CameraOff,
  Check,
  ChevronRight,
  Clock,
  Lock,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { ProfileAvatar } from "@/components/home/ProfileAvatar";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import { DATE2_STORAGE_KEYS, readDate2Storage } from "@/lib/storage/date2Storage";
import {
  addSafetyReportV2,
  appendCallHistoryV2,
  findEligibleConversationForCall,
  getEligibleCallConversations,
  readBlockedUsersV2,
  readCallHistoryV2,
  readExpiredConversationsV2,
  subscribeCallHistoryV2,
  type CallHistoryDirectionV2,
  type CallHistoryEntryV2,
  type CallHistoryOutcomeV2,
  type SafetyReportV2,
} from "@/lib/v2/date2V2State";
import type { AuthUser } from "@/services/auth/types";
import { chatService, type ChatConversation } from "@/services/chat/chatService";

type VideoCallStage =
  | "lobby"
  | "requested"
  | "incoming"
  | "active"
  | "ended"
  | "declined"
  | "moderated"
  | "report";

const VALID_STAGES = new Set<VideoCallStage>([
  "lobby",
  "requested",
  "incoming",
  "active",
  "ended",
  "declined",
  "moderated",
  "report",
]);

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatHistoryTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Just now";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

function makeCallAttemptId(): string {
  return `video-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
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
  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    paramConvId
  );
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [matchesError, setMatchesError] = useState<string | null>(null);
  const [ineligibleNotice, setIneligibleNotice] = useState<string | null>(null);

  const [selfPhotoUrl, setSelfPhotoUrl] = useState<string | undefined>(
    undefined
  );
  const [selfName, setSelfName] = useState<string>("You");
  const [callHistory, setCallHistory] = useState<CallHistoryEntryV2[]>([]);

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

  // Batch D: Mutual consent modal & AI moderation lock (Demo)
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [moderationLockedConvIds, setModerationLockedConvIds] = useState<
    string[]
  >([]);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const selfVideoRef = useRef<HTMLVideoElement | null>(null);
  const lobbyStreamRef = useRef<MediaStream | null>(null);
  const activeStreamRef = useRef<MediaStream | null>(null);

  // Single-log call attempt refs
  const attemptIdRef = useRef<string | null>(
    initialStage === "requested" ||
      initialStage === "incoming" ||
      initialStage === "active"
      ? makeCallAttemptId()
      : null
  );
  const attemptDirectionRef = useRef<CallHistoryDirectionV2>(
    initialStage === "incoming" ? "incoming" : "outgoing"
  );
  const attemptStartedAtRef = useRef<string>(new Date().toISOString());
  const attemptLoggedRef = useRef<boolean>(false);
  const elapsedSecRef = useRef<number>(0);
  const stageRef = useRef<VideoCallStage>(initialStage);
  const mountedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    elapsedSecRef.current = elapsedSec;
  }, [elapsedSec]);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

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

  const stopAllTracks = useCallback(() => {
    stopLobbyStream();
    stopActiveStream();
  }, [stopLobbyStream, stopActiveStream]);

  useEffect(() => {
    const saved = readSavedProfilePhotos();
    setSelfPhotoUrl(saved[0] ?? undefined);

    const sessionUser = readDate2Storage<AuthUser | null>(
      DATE2_STORAGE_KEYS.session,
      null
    );
    const spectrumKey = `date2_v1_spectrum_${sessionUser?.id ?? "guest"}`;
    const extras = readDate2Storage<{
      displayName?: string;
      firstName?: string;
    } | null>(spectrumKey, null);
    const resolvedSelf =
      extras?.firstName?.trim() ||
      extras?.displayName?.trim() ||
      sessionUser?.username ||
      "You";
    setSelfName(resolvedSelf);

    setCallHistory(readCallHistoryV2());
    return subscribeCallHistoryV2(() => {
      setCallHistory(readCallHistoryV2());
    });
  }, []);

  useEffect(() => {
    setStage(initialStage);
    if (initialStage === "active") {
      setElapsedSec(0);
    }
    if (
      initialStage === "requested" ||
      initialStage === "incoming" ||
      initialStage === "active"
    ) {
      attemptIdRef.current = makeCallAttemptId();
      attemptDirectionRef.current =
        initialStage === "incoming" ? "incoming" : "outgoing";
      attemptStartedAtRef.current = new Date().toISOString();
      attemptLoggedRef.current = false;
    }
  }, [initialStage]);

  const loadMatches = useCallback(
    (signal?: AbortSignal) => {
      setLoadingMatches(true);
      setMatchesError(null);
      chatService
        .getConversations(signal)
        .then((res) => {
          const all = res.conversations ?? [];
          setConversations(all);
          const blocked = readBlockedUsersV2();
          const expired = readExpiredConversationsV2();
          const eligible = getEligibleCallConversations(all, blocked, expired);

          if (paramConvId) {
            const match = eligible.find((c) => c.id === paramConvId);
            if (match) {
              setSelectedConvId(match.id);
              setIneligibleNotice(null);
            } else {
              setSelectedConvId(eligible[0]?.id ?? null);
              setIneligibleNotice(
                "That contact is blocked, expired, or no longer matched."
              );
            }
          } else {
            setSelectedConvId((prev) => {
              if (prev && eligible.some((c) => c.id === prev)) return prev;
              return eligible[0]?.id ?? null;
            });
            setIneligibleNotice(null);
          }
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          setMatchesError("Unable to load matches right now.");
        })
        .finally(() => {
          setLoadingMatches(false);
        });
    },
    [paramConvId]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadMatches(controller.signal);
    return () => controller.abort();
  }, [loadMatches]);

  // Compute eligible matches excluding blocked, expired, and unmatched contacts
  const eligibleMatches = useMemo(() => {
    const blocked = readBlockedUsersV2();
    const expired = readExpiredConversationsV2();
    return getEligibleCallConversations(conversations, blocked, expired);
  }, [conversations]);

  const activeMatch = useMemo(() => {
    if (!eligibleMatches.length) return null;
    if (selectedConvId) {
      const found = eligibleMatches.find((c) => c.id === selectedConvId);
      if (found) return found;
    }
    return eligibleMatches[0] ?? null;
  }, [eligibleMatches, selectedConvId]);

  const hasMatch = Boolean(activeMatch);
  const convId = activeMatch?.id ?? "";
  const partnerId = activeMatch?.participant.id ?? "";
  const partnerName = activeMatch?.participant.name ?? paramName ?? "Match";
  const partnerAge = activeMatch?.participant.age;
  const partnerPhoto = activeMatch?.participant.photoUrl;

  const logCurrentVideoAttemptOnce = useCallback(
    (outcome: CallHistoryOutcomeV2, durationOverride?: number) => {
      if (!attemptIdRef.current || attemptLoggedRef.current) return;
      if (!activeMatch && !paramConvId) return;
      attemptLoggedRef.current = true;

      const nextHistory = appendCallHistoryV2({
        id: attemptIdRef.current,
        conversationId: convId || paramConvId || "unknown",
        partnerId: partnerId || convId || "unknown",
        partnerName,
        partnerPhotoUrl: partnerPhoto,
        direction: attemptDirectionRef.current,
        medium: "Video",
        outcome,
        startedAt: attemptStartedAtRef.current,
        durationSec: durationOverride ?? elapsedSecRef.current,
      });
      setCallHistory(nextHistory);
    },
    [activeMatch, convId, paramConvId, partnerId, partnerName, partnerPhoto]
  );

  // Stop lobby stream when leaving lobby
  useEffect(() => {
    if (stage !== "lobby") {
      stopLobbyStream();
    }
  }, [stage, stopLobbyStream]);

  // Stop all tracks on unmount & log active/ringing call if user navigates away mid-call
  useEffect(() => {
    mountedAtRef.current = Date.now();
    return () => {
      stopAllTracks();
      if (
        !attemptLoggedRef.current &&
        attemptIdRef.current &&
        Date.now() - mountedAtRef.current > 400
      ) {
        if (stageRef.current === "active") {
          logCurrentVideoAttemptOnce("completed", elapsedSecRef.current);
        } else if (stageRef.current === "requested") {
          logCurrentVideoAttemptOnce("cancelled", 0);
        } else if (stageRef.current === "incoming") {
          logCurrentVideoAttemptOnce("missed", 0);
        }
      }
    };
  }, [stopAllTracks, logCurrentVideoAttemptOnce]);

  // Active call timer & optional camera stream (only if cameraEnabled was tapped ON)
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
          setCameraEnabled(false);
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

  const handleSelectMatch = (nextConvId: string) => {
    if (stage !== "lobby" || nextConvId === selectedConvId) return;
    // Stop all tracks on contact change
    stopAllTracks();
    setMicEnabled(false);
    setCameraEnabled(false);
    setMediaError(null);
    setIneligibleNotice(null);
    setSelectedConvId(nextConvId);
  };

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

  const beginOutgoingVideoCall = (targetConvId?: string) => {
    if (targetConvId && targetConvId !== selectedConvId) {
      stopAllTracks();
      setMicEnabled(false);
      setCameraEnabled(false);
      setSelectedConvId(targetConvId);
    }
    stopLobbyStream();
    attemptIdRef.current = makeCallAttemptId();
    attemptDirectionRef.current = "outgoing";
    attemptStartedAtRef.current = new Date().toISOString();
    attemptLoggedRef.current = false;
    setElapsedSec(0);
    setStage("requested");
  };

  const handleAcceptCall = () => {
    if (!attemptIdRef.current || attemptLoggedRef.current) {
      attemptIdRef.current = makeCallAttemptId();
      attemptDirectionRef.current = "incoming";
      attemptStartedAtRef.current = new Date().toISOString();
      attemptLoggedRef.current = false;
    }
    setElapsedSec(0);
    setStage("active");
  };

  const handleConnectActive = () => {
    if (!attemptIdRef.current || attemptLoggedRef.current) {
      attemptIdRef.current = makeCallAttemptId();
      attemptDirectionRef.current = "outgoing";
      attemptStartedAtRef.current = new Date().toISOString();
      attemptLoggedRef.current = false;
    }
    setElapsedSec(0);
    setStage("active");
  };

  const handleDeclineCall = () => {
    stopAllTracks();
    logCurrentVideoAttemptOnce("declined", 0);
    setStage("declined");
  };

  const handleCancelRequest = () => {
    stopAllTracks();
    logCurrentVideoAttemptOnce("cancelled", 0);
    setStage("lobby");
  };

  const handleEndCall = () => {
    stopAllTracks();
    logCurrentVideoAttemptOnce("completed", elapsedSecRef.current);
    setStage("ended");
  };

  // TODO(backend): POST /v1/calls/:id/moderation-lock
  const handleTriggerModerationLock = () => {
    stopAllTracks();
    logCurrentVideoAttemptOnce("completed", elapsedSecRef.current);
    if (convId) {
      setModerationLockedConvIds((prev) =>
        prev.includes(convId) ? prev : [...prev, convId]
      );
    }
    addSafetyReportV2({
      id: `rep-mod-${Date.now()}`,
      partnerName,
      category: "Inappropriate content",
      details:
        "Session terminated by simulated on-device AI safety moderation check (Demo).",
      createdAt: new Date().toISOString(),
    });
    setStage("moderated");
  };

  const returnToChat = () => {
    stopAllTracks();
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
          onBack={handleEndCall}
          headerRightSlot={
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-2.5 py-1 text-[11px] font-semibold text-[var(--d2-muted)]">
                <Lock className="h-3 w-3" />
                <span>Match locked</span>
              </span>
              <span className="inline-flex items-center rounded-full bg-[var(--d2-pale-lime)] px-3 py-1 text-xs font-bold tabular-nums text-[var(--d2-pale-lime-ink)]">
                {formatTimer(elapsedSec)}
              </span>
            </div>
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
              <ProfileAvatar
                name={partnerName}
                photoUrl={partnerPhoto}
                size="lg"
                className="!h-24 !w-24 !text-3xl !border-2 !border-[var(--d2-lime)]"
              />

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

            {/* 5 Controls: Mute, Camera, Flip, Speaker, Report */}
            <div className="grid grid-cols-3 gap-3 text-center sm:grid-cols-5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="flex min-h-[48px] flex-col items-center gap-1.5"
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
                onClick={() => {
                  if (cameraEnabled) {
                    stopActiveStream();
                    setCameraEnabled(false);
                  } else {
                    setCameraEnabled(true);
                  }
                }}
                className="flex min-h-[48px] flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full border border-[var(--d2-hairline)] ${
                    cameraEnabled
                      ? "bg-[var(--d2-card)] text-[var(--d2-ink)]"
                      : "bg-[var(--d2-muted-fill)] text-[var(--d2-muted)]"
                  }`}
                >
                  {cameraEnabled ? (
                    <Camera className="h-5 w-5" />
                  ) : (
                    <CameraOff className="h-5 w-5" />
                  )}
                </span>
                <span className="text-xs font-medium text-[var(--d2-muted)]">
                  {cameraEnabled ? "Camera on" : "Camera off"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="flex min-h-[48px] flex-col items-center gap-1.5"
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
                className="flex min-h-[48px] flex-col items-center gap-1.5"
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
                onClick={() => {
                  stopAllTracks();
                  logCurrentVideoAttemptOnce("completed", elapsedSecRef.current);
                  setStage("report");
                }}
                className="flex min-h-[48px] flex-col items-center gap-1.5"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-danger)] hover:bg-[var(--d2-danger-soft)]">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-[var(--d2-muted)]">
                  Report
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-2.5 text-xs">
              <span className="text-[var(--d2-muted)]">
                On-device AI moderation preview
              </span>
              <button
                type="button"
                onClick={handleTriggerModerationLock}
                className="min-h-[36px] rounded-[8px] border border-[var(--d2-danger)]/40 bg-[var(--d2-danger-soft)] px-3 font-semibold text-[var(--d2-danger)] hover:opacity-90"
              >
                Simulate NSFW Lock (Demo)
              </button>
            </div>

            <button
              type="button"
              onClick={handleEndCall}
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

  // Terminated by AI Moderation (Demo)
  if (stage === "moderated") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="video-call"
          topBarTitle="Video call"
          eyebrow="SAFETY GUARDRAIL"
          title="Terminated by AI Moderation"
          subtitle="Live video and audio streams were disconnected immediately."
          onBack={() => setStage("lobby")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--d2-danger-soft)] text-[var(--d2-danger)]">
              <ShieldAlert className="h-8 w-8" />
            </div>

            <div className="rounded-[18px] border border-[var(--d2-danger)]/35 bg-[var(--d2-danger-soft)] p-5">
              <p className="text-sm font-bold text-[var(--d2-danger)]">
                Moderation lock active (Demo)
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--d2-ink)]">
                Our safety guardrail paused this video session with {partnerName} and saved a local safety record on this device. No external authorities or servers were notified in Demo mode.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setStage("lobby")}
                className="v2-btn-secondary w-full"
              >
                Back to lobby
              </button>
              <button
                type="button"
                onClick={returnToChat}
                className="v2-btn-primary w-full"
              >
                Back to chat
              </button>
            </div>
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
          subtitle="You can return to your conversation or start another call."
          onBack={() => setStage("lobby")}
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

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setStage("lobby")}
                className="v2-btn-secondary w-full"
              >
                Video Call Lobby
              </button>
              <button
                type="button"
                onClick={returnToChat}
                className="v2-btn-primary w-full"
              >
                Back to chat
              </button>
            </div>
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
          onBack={() => setStage("lobby")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="flex justify-center">
              <ProfileAvatar
                name={partnerName}
                photoUrl={partnerPhoto}
                size="lg"
                className="!h-24 !w-24 !text-3xl"
              />
            </div>

            <div className="rounded-[16px] bg-[var(--d2-pale-lime)] p-5">
              <p className="text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
                Keep the conversation going
              </p>
              <p className="mt-1 text-xs text-[var(--d2-pale-lime-muted)]">
                You can still send {partnerName} a message.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setStage("lobby")}
                className="v2-btn-secondary w-full"
              >
                Back to lobby
              </button>
              <button
                type="button"
                onClick={returnToChat}
                className="v2-btn-primary w-full"
              >
                Back to chat
              </button>
            </div>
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
          onBack={handleDeclineCall}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="flex justify-center py-6">
              <ProfileAvatar
                name={partnerName}
                photoUrl={partnerPhoto}
                size="lg"
                className="!h-24 !w-24 !text-3xl"
              />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleAcceptCall}
                className="v2-btn-primary w-full"
              >
                Accept video call
              </button>
              <button
                type="button"
                onClick={handleDeclineCall}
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

  // Page 34: Outgoing Video Call Requested (selector locked during call)
  if (stage === "requested") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="video-call"
          topBarTitle="Video call"
          eyebrow={`CONVERSATION WITH ${partnerName.toUpperCase()}`}
          title="Video call requested"
          subtitle={`The call connects once ${partnerName} accepts.`}
          onBack={handleCancelRequest}
          headerRightSlot={
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-2.5 py-1 text-[11px] font-semibold text-[var(--d2-muted)]">
              <Lock className="h-3 w-3" />
              <span>Match locked</span>
            </span>
          }
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="flex flex-col items-center justify-center gap-4 py-6">
              <ProfileAvatar
                name={partnerName}
                photoUrl={partnerPhoto}
                size="lg"
                className="!h-24 !w-24 !text-3xl"
              />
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
                  onClick={handleConnectActive}
                  className="v2-btn-primary flex-1 text-xs"
                >
                  Connect call
                </button>
                <button
                  type="button"
                  onClick={handleDeclineCall}
                  className="v2-btn-secondary flex-1 text-xs"
                >
                  Simulate decline
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCancelRequest}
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
        <div className="space-y-5">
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

          {ineligibleNotice && (
            <div
              role="status"
              className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-warning-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-warning)]"
            >
              {ineligibleNotice}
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
            {/* Dark Video Preview Card + Mic/Camera Controls */}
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
                    <ProfileAvatar
                      name={selfName}
                      photoUrl={selfPhotoUrl}
                      size="lg"
                      className="!h-16 !w-16 !text-xl !border-2 !border-[var(--d2-lime)]"
                    />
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

            {/* Match Panel & Match Selector Beside Preview */}
            <div className="min-w-0 space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 lg:col-span-4">
              {loadingMatches ? (
                <p className="text-sm font-medium text-[var(--d2-muted)]">
                  Loading eligible matches...
                </p>
              ) : !hasMatch ? (
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-[var(--d2-ink)]">
                    No eligible matches to call
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--d2-muted)]">
                    Only active, unblocked, non-expired matches appear here.
                    Explore profiles to make a match first.
                  </p>
                  <Link href="/explore" className="v2-btn-primary w-full">
                    Explore profiles
                  </Link>
                </div>
              ) : (
                <>
                  {/* Match Selector built from eligible conversations */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="d2-video-match-select"
                        className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]"
                      >
                        CALL MATCH ({eligibleMatches.length})
                      </label>
                    </div>
                    <select
                      id="d2-video-match-select"
                      value={convId}
                      onChange={(e) => handleSelectMatch(e.target.value)}
                      className="date2-input-base !min-h-[42px] !py-2 text-xs font-semibold"
                    >
                      {eligibleMatches.map((match) => (
                        <option key={match.id} value={match.id}>
                          {match.participant.name}
                          {match.participant.age
                            ? `, ${match.participant.age}`
                            : ""}
                          {match.participant.location
                            ? ` · ${match.participant.location}`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-3 border-t border-[var(--d2-hairline)] pt-3">
                    <ProfileAvatar
                      name={partnerName}
                      photoUrl={partnerPhoto}
                      size="md"
                    />
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-[var(--d2-ink)]">
                        {partnerName}
                        {partnerAge ? `, ${partnerAge}` : ""}
                      </h2>
                      <p className="truncate text-xs text-[var(--d2-muted)]">
                        {activeMatch?.participant.location ?? "Your match"}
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

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={moderationLockedConvIds.includes(convId)}
                      onClick={() => setConsentModalOpen(true)}
                      className="v2-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Video className="h-4 w-4" />
                      <span>
                        {moderationLockedConvIds.includes(convId)
                          ? "Call locked by moderation"
                          : "Start video call"}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={moderationLockedConvIds.includes(convId)}
                      onClick={() => {
                        stopLobbyStream();
                        attemptIdRef.current = makeCallAttemptId();
                        attemptDirectionRef.current = "incoming";
                        attemptStartedAtRef.current = new Date().toISOString();
                        attemptLoggedRef.current = false;
                        setStage("incoming");
                      }}
                      className="v2-btn-secondary w-full text-xs disabled:opacity-50"
                    >
                      Preview incoming call request
                    </button>
                  </div>

                  <div className="flex items-center gap-2 rounded-[12px] bg-[var(--d2-pale-lime)] px-3.5 py-2.5 text-xs font-medium text-[var(--d2-pale-lime-ink)]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
                    <span>You can leave the call at any time.</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Call History Section (date2_v2_call_history, per-user, newest first, max 100, no seeded entries) */}
          <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[var(--d2-blue)]" />
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  Call history
                </h2>
              </div>
              <span className="text-xs font-medium tabular-nums text-[var(--d2-muted)]">
                {callHistory.length}{" "}
                {callHistory.length === 1 ? "call" : "calls"}
              </span>
            </div>

            {callHistory.length === 0 ? (
              <div className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-4">
                <p className="text-xs font-semibold text-[var(--d2-ink)]">
                  No calls yet
                </p>
                <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                  Completed, declined, or cancelled video and voice calls will
                  appear here.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {callHistory.map((entry) => {
                  const eligibleTarget = findEligibleConversationForCall(
                    {
                      conversationId: entry.conversationId,
                      partnerId: entry.partnerId,
                    },
                    eligibleMatches
                  );
                  const isEligible = Boolean(eligibleTarget);
                  const DirectionIcon =
                    entry.direction === "incoming"
                      ? ArrowDownLeft
                      : ArrowUpRight;

                  return (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <ProfileAvatar
                          name={entry.partnerName}
                          photoUrl={entry.partnerPhotoUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-[var(--d2-ink)]">
                              {entry.partnerName}
                            </p>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-card)] px-2 py-0.5 text-[10px] font-bold text-[var(--d2-ink)]">
                              {entry.medium === "Video" ? (
                                <Video className="h-3 w-3 text-[var(--d2-blue)]" />
                              ) : (
                                <Phone className="h-3 w-3 text-[var(--d2-blue)]" />
                              )}
                              <span>{entry.medium}</span>
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium capitalize text-[var(--d2-muted)]">
                              <DirectionIcon className="h-3 w-3" />
                              <span>{entry.direction}</span>
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs tabular-nums text-[var(--d2-muted)]">
                            <span className="capitalize">{entry.outcome}</span>{" "}
                            · {formatHistoryTimestamp(entry.startedAt)} ·{" "}
                            {entry.durationSec > 0
                              ? formatTimer(entry.durationSec)
                              : "—"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!isEligible}
                        onClick={() => {
                          if (!eligibleTarget) return;
                          if (entry.medium === "Voice") {
                            router.push(
                              `/chats?id=${encodeURIComponent(eligibleTarget.id)}`
                            );
                            return;
                          }
                          beginOutgoingVideoCall(eligibleTarget.id);
                        }}
                        title={
                          isEligible
                            ? `Call ${entry.partnerName} again`
                            : "Contact is blocked, expired, or unmatched"
                        }
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--d2-lime)] px-3.5 text-xs font-bold text-[var(--d2-ink-on-lime)] transition-colors hover:bg-[var(--d2-lime-hover)] disabled:cursor-not-allowed disabled:bg-[var(--d2-card)] disabled:text-[var(--d2-muted)]"
                      >
                        {entry.medium === "Video" ? (
                          <Video className="h-3.5 w-3.5" />
                        ) : (
                          <Phone className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isEligible ? "Call again" : "Unavailable"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {consentModalOpen && hasMatch && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mutual video call consent"
              onClick={() => setConsentModalOpen(false)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 shadow-2xl"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[var(--d2-blue)]" />
                  <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                    Mutual consent check
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[var(--d2-muted)]">
                  Calls connect with {partnerName} only after both people opt in. Keep cameras appropriate—on-device AI moderation (Demo) automatically disconnects flagged streams.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row-reverse">
                  <button
                    type="button"
                    onClick={() => {
                      setConsentModalOpen(false);
                      beginOutgoingVideoCall();
                    }}
                    className="v2-btn-primary flex-1"
                  >
                    Agree &amp; ring {partnerName}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConsentModalOpen(false)}
                    className="v2-btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
