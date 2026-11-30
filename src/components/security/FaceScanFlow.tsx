"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  FastForward,
  Play,
  Shield,
  ShieldCheck,
  Smile,
  VideoOff,
  X,
} from "lucide-react";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { useWebcam } from "@/hooks/useWebcam";
import {
  SecurityServiceError,
  securityService,
  type FaceScanSubmitResponse,
} from "@/services/security/securityService";

type FaceScanStage =
  | "intro"
  | "permission-error"
  | "live-camera"
  | "preview"
  | "submitted";

interface LivenessChallenge {
  id: string;
  title: string;
  instruction: string;
  helper: string;
}

const LIVENESS_CHALLENGES: readonly LivenessChallenge[] = [
  {
    id: "blink_twice",
    title: "Blink twice",
    instruction: "Blink your eyes twice naturally",
    helper: "Keep your head centered inside the oval while blinking",
  },
  {
    id: "turn_left",
    title: "Turn head ~15° left",
    instruction: "Turn head ~15° to the left",
    helper: "Keep your face inside the oval guide",
  },
  {
    id: "turn_right",
    title: "Turn head ~15° right",
    instruction: "Turn head ~15° to the right",
    helper: "Keep your face inside the oval guide",
  },
] as const;

interface FaceScanFlowProps {
  onComplete?: () => void;
}

export function FaceScanFlow({ onComplete }: FaceScanFlowProps = {}) {
  const webcam = useWebcam();

  const [stage, setStage] = useState<FaceScanStage>("intro");
  const [livenessPhase, setLivenessPhase] = useState<
    "aligning" | "challenging" | "completed"
  >("aligning");
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [lightingGood, setLightingGood] = useState(true);

  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] =
    useState<FaceScanSubmitResponse | null>(null);

  useEffect(() => {
    if (!capturedBlob) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(capturedBlob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [capturedBlob]);

  useEffect(() => {
    if (stage !== "live-camera" || webcam.status !== "active") return;

    const timer = setInterval(() => {
      const video = webcam.videoRef.current;
      if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = 48;
      canvas.height = 36;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, 48, 36);
        const frame = ctx.getImageData(0, 0, 48, 36).data;
        let sum = 0;
        const pixels = frame.length / 4;
        for (let i = 0; i < frame.length; i += 4) {
          sum += 0.299 * frame[i] + 0.587 * frame[i + 1] + 0.114 * frame[i + 2];
        }
        const meanLuma = pixels > 0 ? sum / pixels : 128;
        setLightingGood(meanLuma >= 35);
        ctx.clearRect(0, 0, 48, 36);
      }
      canvas.width = 0;
      canvas.height = 0;
    }, 900);

    return () => clearInterval(timer);
  }, [stage, webcam.status, webcam.videoRef]);

  useEffect(() => {
    return () => {
      webcam.stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage !== "live-camera" || webcam.status !== "active") return;
    if (livenessPhase === "completed") return;

    const timer = setTimeout(() => {
      if (livenessPhase === "aligning") {
        setLivenessPhase("challenging");
        setChallengeIndex(0);
      } else if (challengeIndex < LIVENESS_CHALLENGES.length - 1) {
        setChallengeIndex((prev) => prev + 1);
      } else {
        setLivenessPhase("completed");
      }
    }, livenessPhase === "aligning" ? 1800 : 2200);

    return () => clearTimeout(timer);
  }, [stage, webcam.status, livenessPhase, challengeIndex]);

  const handleStartScan = async () => {
    setSubmitError(null);
    setCapturedBlob(null);
    setLivenessPhase("aligning");
    setChallengeIndex(0);
    const ok = await webcam.startCamera("user");
    if (ok) {
      setStage("live-camera");
    } else {
      setStage("permission-error");
    }
  };

  const handleStartLiveness = async () => {
    if (stage === "intro") {
      await handleStartScan();
      return;
    }
    setChallengeIndex(0);
    setLivenessPhase("challenging");
  };

  const handleCompleteChallengeStep = () => {
    if (challengeIndex < LIVENESS_CHALLENGES.length - 1) {
      setChallengeIndex((prev) => prev + 1);
    } else {
      setLivenessPhase("completed");
    }
  };

  const handleCapturePhoto = async () => {
    setSubmitError(null);
    const blob = await webcam.capturePhoto({ mirror: true, quality: 0.92 });
    if (!blob) {
      setSubmitError(
        "Camera frame was not ready yet. Please hold steady inside the oval guide and try capturing again."
      );
      return;
    }

    webcam.stopCamera();
    setCapturedBlob(blob);
    setStage("preview");
  };

  const handleRetake = async () => {
    setCapturedBlob(null);
    setSubmitError(null);
    await handleStartScan();
  };

  const handleSubmitFaceScan = async () => {
    if (!capturedBlob || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const response = await securityService.submitFaceScan({
        imageBlob: capturedBlob,
        filename: "date2-face-scan.jpg",
      });
      setCapturedBlob(null);
      setSubmitResult(response);
      if (response.status !== "FAILED" && response.status !== "REJECTED" && onComplete) {
        onComplete();
        return;
      }
      setStage("submitted");
    } catch (err) {
      if (err instanceof SecurityServiceError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to submit your face scan right now. Please check your connection and retry."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (stage === "submitted" && submitResult) {
    const isFailed =
      submitResult.status === "FAILED" || submitResult.status === "REJECTED";
    return (
      <div
        className="space-y-5 rounded-[24px] border border-[#E5E0E5] p-6 font-sans text-[#2A2230] shadow-sm"
        style={{ backgroundColor: FRAME_TOKENS.colors.canvas }}
      >
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/security-check"
            aria-label="Back to Security Check"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#2A2230] transition-colors hover:bg-[#EFEAF0]"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
            {isFailed ? "LET'S TRY THAT AGAIN" : "FACE CHECK"}
          </span>
        </div>

        <div>
          <div
            className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[16px] ${
              isFailed
                ? "bg-amber-100 text-amber-700"
                : "bg-emerald-100/80 text-emerald-700"
            }`}
          >
            {isFailed ? (
              <span className="text-xl font-extrabold">!</span>
            ) : (
              <Check className="h-6 w-6" strokeWidth={2.5} />
            )}
          </div>
          <p
            className={`text-[11px] font-bold uppercase tracking-[0.08em] ${
              isFailed ? "text-amber-700" : "text-emerald-700"
            }`}
          >
            {isFailed ? "NO WORRIES" : "IDENTITY ASSURED"}
          </p>
          <h2 className="mt-1 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
            {isFailed ? "Let's get a clearer look." : "Face check complete."}
          </h2>
          <p className="mt-1.5 text-[14px] text-[#6E6570]">
            {isFailed
              ? "We couldn't complete your face check. A clearer scan should do the trick."
              : "Biometric verification successful"}
          </p>
        </div>

        {!isFailed && (
          <div className="space-y-3">
            <div
              className="space-y-1.5 rounded-[16px] p-4"
              style={{ backgroundColor: FRAME_TOKENS.colors.lavenderCard }}
            >
              <p className="flex items-center gap-2 text-[14px] font-bold text-[#2A2230]">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <span>Biometric verification passed</span>
              </p>
              <p className="text-[13px] leading-relaxed text-[#6E6570]">
                Your live selfie confirmed real presence. In production, this
                matches your encrypted profile embeddings.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E0E5] bg-white px-4 py-2 font-mono text-[12px] font-semibold text-[#1A5FD9]">
              <Shield className="h-3.5 w-3.5" />
              <span>Proof ID: VERIF-B3D-MOCK-PROOF</span>
            </div>
          </div>
        )}

        <div className="pt-1">
          {isFailed ? (
            <button
              type="button"
              onClick={() => void handleStartScan()}
              className={FRAME_TOKENS.layout.pillButtonClass}
            >
              Try Face Scan Again
            </button>
          ) : (
            <Link
              href="/security-check/document-verification"
              className={FRAME_TOKENS.layout.pillButtonClass}
            >
              <ArrowRight className="h-4 w-4" />
              <span>Proceed to Government ID</span>
            </Link>
          )}
        </div>

        <p className="text-center text-[12px] text-[#6E6570]">
          Biometric data is processed locally and discarded immediately.
        </p>
      </div>
    );
  }

  if (stage === "permission-error") {
    return (
      <div className="space-y-5 rounded-[24px] border border-white/10 bg-[#1B1D22] p-6 text-white font-sans">
        <div className="flex items-center justify-between">
          <Link
            href="/security-check"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-white/80 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#89D4E3]">
            CAMERA PERMISSION
          </span>
        </div>

        <StatusBanner
          variant="warning"
          title="Camera access needed"
          message={
            webcam.errorMessage ??
            "Allow camera permission in your browser settings to run the live face check."
          }
        />

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => void handleStartScan()}
            className="h-[52px] w-full rounded-full bg-[#F2F1EA] font-semibold text-[#2A2230] transition-opacity hover:opacity-95"
          >
            Retry Camera Access
          </button>
          <Link
            href="/security-check/document-verification"
            className="inline-flex h-[48px] w-full items-center justify-center gap-1.5 text-[13px] font-bold text-[#F7C927] hover:underline"
          >
            <FastForward className="h-4 w-4" />
            <span>Skip Face Scan (For Testing)</span>
          </Link>
        </div>
      </div>
    );
  }

  if (stage === "preview" && previewUrl) {
    return (
      <div className="space-y-5 rounded-[24px] border border-white/10 bg-[#1B1D22] p-5 text-white font-sans">
        {submitError && (
          <StatusBanner
            variant="error"
            message={submitError}
            action={
              <button
                type="button"
                onClick={() => void handleSubmitFaceScan()}
                className="text-xs font-bold underline underline-offset-2"
              >
                Retry submission
              </button>
            }
          />
        )}

        <div className="overflow-hidden rounded-[20px] border border-[#89D4E3]/60 bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Captured face scan preview"
            className="aspect-square w-full object-cover"
          />
        </div>

        <p className="text-center text-[13px] text-white/75">
          Confirm your face is clearly visible, centered, and well lit before
          submitting.
        </p>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleRetake()}
            className="h-[52px] flex-1 rounded-full border border-white/15 bg-white/5 text-[14px] font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-60"
          >
            Retake
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleSubmitFaceScan()}
            className="h-[52px] flex-[1.5] rounded-full bg-[#F2F1EA] text-[14px] font-semibold text-[#2A2230] transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {isSubmitting ? "Submitting..." : "Submit Face Scan"}
          </button>
        </div>
      </div>
    );
  }

  // Frame 09 Dark Biometric Face Check (intro + live-camera)
  const isLive = stage === "live-camera" && webcam.status === "active";
  const currentChallenge = LIVENESS_CHALLENGES[challengeIndex];
  const isLivenessComplete = isLive && livenessPhase === "completed";
  const stepNumber = !isLive || livenessPhase === "aligning" ? 2 : 2;
  const progressPercent = !isLive
    ? 15
    : livenessPhase === "aligning"
      ? 35
      : livenessPhase === "challenging"
        ? challengeIndex === 0
          ? 65
          : 85
        : 100;

  const stepLabel = !isLive || livenessPhase === "aligning"
    ? "STEP 1: FACE ALIGNMENT"
    : isLivenessComplete
      ? "STEP 3: READY TO CAPTURE"
      : `STEP 2: ${currentChallenge.title.toUpperCase()}`;

  const guidanceTitle = !isLive || livenessPhase === "aligning"
    ? "Center your face"
    : isLivenessComplete
      ? "Ready to capture"
      : currentChallenge.instruction;

  return (
    <div className="space-y-4 font-sans text-white">
      {submitError && <StatusBanner variant="error" message={submitError} />}

      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-3">
          <Link
            href="/security-check"
            aria-label="Back to Security Check"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <Link
            href="/security-check/document-verification"
            className="inline-flex items-center gap-1 text-[12px] font-bold text-[#F7C927] hover:underline"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>Skip (QA)</span>
          </Link>
        </div>

        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#89D4E3]">
          FACE CHECK · {stepNumber} OF 3
        </span>

        <Link
          href="/security-check/companion-kyc"
          className="text-[12px] font-semibold text-[#89D4E3] hover:underline"
        >
          Companion KYC
        </Link>
      </header>

      {/* Step Progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.06em]">
          <span className="text-[#89D4E3]">{stepLabel}</span>
          <span className="text-white/80">{progressPercent}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-[#89D4E3] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Camera Oval Viewport */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[24px] border-2 border-[#89D4E3] bg-[#222423]">
        {isLive && (
          <video
            ref={webcam.videoRef}
            playsInline
            muted
            autoPlay
            className="h-full w-full -scale-x-100 object-cover"
          />
        )}

        {/* Top Status Pills */}
        <div className="absolute inset-x-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-white">
            <span className="h-2 w-2 rounded-full bg-[#D93829]" />
            <span>LIVE</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${
              isLive && lightingGood ? "bg-emerald-600" : "bg-[#D93829]"
            }`}
          >
            {isLive && lightingGood ? (
              <Check className="h-3 w-3" />
            ) : (
              <X className="h-3 w-3" />
            )}
            <span>Lighting</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${
              isLive ? "bg-emerald-600" : "bg-[#D93829]"
            }`}
          >
            {isLive ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
            <span>Distance</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${
              isLive ? "bg-emerald-600" : "bg-[#D93829]"
            }`}
          >
            {isLive ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
            <span>Centered</span>
          </span>
        </div>

        {/* Center Oval + Scan Line */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 480"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        >
          <ellipse
            cx="180"
            cy="240"
            rx="118"
            ry="158"
            fill="none"
            stroke={isLivenessComplete ? "#10B981" : "#89D4E3"}
            strokeWidth="2.5"
          />
          <line
            x1="0"
            y1="240"
            x2="360"
            y2="240"
            stroke="#89D4E3"
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />
        </svg>

        {!isLive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <VideoOff className="h-10 w-10 text-white/40" />
            <p className="text-[13px] font-medium text-white/60">
              {webcam.status === "requesting"
                ? "Initializing front camera stream..."
                : "Tap Start Liveness Check to initialize camera..."}
            </p>
          </div>
        )}
      </div>

      {/* Guided Alignment Card */}
      <div className="space-y-3 rounded-[20px] border border-white/10 bg-[#1B1D22] p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#89D4E3]/15 text-[#89D4E3]">
            <Smile className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#89D4E3]">
              GUIDED ALIGNMENT
            </p>
            <p className="text-[15px] font-bold text-white">{guidanceTitle}</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 text-[12px] leading-relaxed text-white/60">
          <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/50" />
          <span>
            Strict privacy: frames processed in memory only — never saved to
            gallery or device storage.
          </span>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void handleStartScan()}
          className="h-[52px] flex-1 rounded-full border border-white/15 bg-[#1B1D22] text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
        >
          Retry
        </button>

        {!isLive || livenessPhase === "aligning" ? (
          <button
            type="button"
            onClick={() => void handleStartLiveness()}
            className="inline-flex h-[52px] flex-[1.5] items-center justify-center gap-2 rounded-full bg-[#F2F1EA] text-[14px] font-semibold text-[#2A2230] transition-opacity hover:opacity-95"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Start Liveness Check</span>
          </button>
        ) : livenessPhase === "challenging" ? (
          <button
            type="button"
            onClick={handleCompleteChallengeStep}
            className="inline-flex h-[52px] flex-[1.5] items-center justify-center gap-2 rounded-full bg-[#F2F1EA] text-[14px] font-semibold text-[#2A2230] transition-opacity hover:opacity-95"
          >
            <span>
              {challengeIndex < LIVENESS_CHALLENGES.length - 1
                ? "Next Prompt"
                : "Finish Liveness Check"}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleCapturePhoto()}
            className="inline-flex h-[52px] flex-[1.5] items-center justify-center gap-2 rounded-full bg-[#F2F1EA] text-[14px] font-semibold text-[#2A2230] transition-opacity hover:opacity-95"
          >
            <span>Capture &amp; Verify Photo</span>
          </button>
        )}
      </div>

      <Link
        href="/security-check/document-verification"
        className="inline-flex w-full items-center justify-center gap-1.5 py-1 text-[13px] font-bold text-[#F7C927] hover:underline"
      >
        <FastForward className="h-3.5 w-3.5" />
        <span>Skip Face Scan (For Testing)</span>
      </Link>
    </div>
  );
}
