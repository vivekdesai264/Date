"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { useWebcam } from "@/hooks/useWebcam";
import {
  SecurityServiceError,
  securityService,
  type FaceScanSubmitResponse,
} from "@/services/security/securityService";
import { VerificationStatusBadge } from "./VerificationStatusBadge";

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

/** Exact active liveness sequence from Flutter BiometricLivenessAction */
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

  // Manage volatile preview URL lifecycle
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

  // Lightweight volatile canvas luminance check while live webcam is active (never stores frames)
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

  // Ensure tracks always stop when navigating away
  useEffect(() => {
    return () => {
      webcam.stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const handleCancelCamera = () => {
    webcam.stopCamera();
    setCapturedBlob(null);
    setSubmitError(null);
    setStage("intro");
  };

  const handleStartLiveness = () => {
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
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <VerificationStatusBadge status={submitResult.overallStatus} />
          {submitResult.isMockResponse && (
            <span className="rounded-full bg-[var(--lime-soft)] px-3 py-1 text-xs font-bold text-[var(--ink)]">
              Local Verification Queue
            </span>
          )}
        </div>

        <div
          className={`rounded-[20px] border p-5 sm:p-6 ${
            isFailed
              ? "border-[var(--pink)]/25 bg-[var(--pink-soft)]"
              : "border-[var(--line)] bg-[var(--lime-soft)]"
          }`}
        >
          <p
            className={`text-[11px] font-bold uppercase tracking-[0.08em] ${
              isFailed ? "text-[var(--pink)]" : "text-[var(--muted)]"
            }`}
          >
            {isFailed ? "FACE SCAN" : "FACE SCAN COMPLETE"}
          </p>
          <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[var(--ink)]">
            {isFailed ? "Try the scan again" : "Face scan complete"}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {submitResult.message}
          </p>
        </div>

        {submitResult.submissionId && (
          <div className="rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-4 py-3 text-xs">
            <span className="font-bold text-[var(--ink)]">Proof ID: </span>
            <code className="font-mono font-bold text-[var(--blue)]">
              {submitResult.submissionId}
            </code>
          </div>
        )}

        <div className="rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4 text-xs leading-relaxed text-[var(--muted)]">
          <strong className="text-[var(--ink)]">Biometric Privacy:</strong>{" "}
          Temporary camera buffers and raw canvas image data have been cleared
          from browser memory. No selfies are saved in browser storage.
        </div>

        <div className="flex flex-col gap-3">
          {isFailed ? (
            <SubmitButton type="button" onClick={() => void handleStartScan()}>
              Retry face scan
            </SubmitButton>
          ) : (
            <Link
              href="/security-check/document-verification"
              className="v2-btn-primary w-full"
            >
              Continue to ID
            </Link>
          )}
          <Link
            href="/security-check/status"
            className="v2-btn-secondary w-full"
          >
            View Verification Status
          </Link>
        </div>
      </div>
    );
  }

  if (stage === "permission-error") {
    const isInsecureContext = webcam.status === "insecure-context";
    const isPermissionDenied = webcam.status === "permission-denied";
    const isUnavailable = webcam.status === "unavailable";

    const bannerTitle = isInsecureContext
      ? "Secure Context Required (HTTPS or Localhost)"
      : isPermissionDenied
        ? "Camera Permission Required"
        : isUnavailable
          ? "Camera Hardware Unavailable"
          : "Camera In Use or Unavailable";

    return (
      <div className="space-y-5">
        <VerificationStatusBadge status="CAMERA_PERMISSION_REQUIRED" />

        <div className="rounded-[20px] border border-[var(--line)] bg-[var(--sage)] p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
            FACE SCAN
          </p>
          <h2 className="mt-1 text-lg font-extrabold text-[var(--ink)]">
            {bannerTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            {webcam.errorMessage ??
              "date² uses your camera for your face scan and ID photos."}
          </p>
        </div>

        <div className="space-y-3 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-5 text-sm">
          <h3 className="font-bold text-[var(--ink)]">
            {isInsecureContext
              ? "How to fix secure context access"
              : isPermissionDenied
                ? "How to allow camera permissions"
                : "How to troubleshoot your camera"}
          </h3>
          {isInsecureContext ? (
            <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--muted)]">
              <li>
                Open this page using <strong>http://localhost:3000</strong>,{" "}
                <strong>http://127.0.0.1:3000</strong>, or an{" "}
                <strong>https://</strong> URL (browsers block camera APIs on
                insecure LAN IPs).
              </li>
              <li>
                Once on a secure URL, click <strong>Allow camera</strong> below.
              </li>
            </ol>
          ) : isPermissionDenied ? (
            <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--muted)]">
              <li>
                Click the camera or lock icon in your browser&apos;s address bar.
              </li>
              <li>
                Set <strong>Camera</strong> permission to <strong>Allow</strong>{" "}
                for this site.
              </li>
              <li>
                Click <strong>Allow camera</strong> below to request a fresh
                video stream.
              </li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--muted)]">
              <li>
                Ensure a webcam is connected and enabled in your device&apos;s
                OS privacy settings.
              </li>
              <li>
                Close any other video call, tab, or camera app that may be
                locking the camera.
              </li>
              <li>
                Click <strong>Allow camera</strong> below, or return to the
                Security Check overview.
              </li>
            </ol>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <SubmitButton type="button" onClick={() => void handleStartScan()}>
            Allow camera
          </SubmitButton>
          <SubmitButton
            type="button"
            variant="secondary"
            onClick={handleCancelCamera}
          >
            Not now
          </SubmitButton>
        </div>
      </div>
    );
  }

  if (stage === "live-camera") {
    const currentChallenge = LIVENESS_CHALLENGES[challengeIndex];
    const isLivenessComplete = livenessPhase === "completed";
    const progressPercent =
      livenessPhase === "aligning"
        ? 25
        : livenessPhase === "challenging"
          ? 35 + Math.round(((challengeIndex + 1) / LIVENESS_CHALLENGES.length) * 45)
          : 90;

    return (
      <div className="space-y-5">
        {submitError && <StatusBanner variant="error" message={submitError} />}

        {/* Top Progress Header */}
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--line)]" />
            <div className="h-1 rounded-full bg-[var(--line)]" />
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em]">
            <span className="text-[var(--muted)]">
              {livenessPhase === "aligning"
                ? "Center your face"
                : isLivenessComplete
                  ? "Ready to capture"
                  : `Challenge ${challengeIndex + 1} of ${LIVENESS_CHALLENGES.length}`}
            </span>
            <span className="text-[var(--blue)]">{progressPercent}%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Live Mirrored Webcam Viewport + SVG Oval Alignment Guide */}
          <div className="lg:col-span-7">
            <div
              className={`relative mx-auto aspect-[3/4] w-full max-w-[300px] overflow-hidden rounded-[20px] border-2 bg-[var(--sage)] sm:max-w-[360px] lg:max-w-[400px] ${
                isLivenessComplete
                  ? "border-[var(--lime)]"
                  : lightingGood
                    ? "border-[var(--line)]"
                    : "border-[var(--pink)]"
              }`}
            >
              <video
                ref={webcam.videoRef}
                playsInline
                muted
                autoPlay
                className="h-full w-full -scale-x-100 object-cover"
              />

              {/* SVG oval cutout guide */}
              <svg
                aria-hidden="true"
                viewBox="0 0 400 300"
                preserveAspectRatio="xMidYMid slice"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  <mask id="date2-face-oval-cutout">
                    <rect width="400" height="300" fill="white" />
                    <ellipse cx="200" cy="148" rx="86" ry="112" fill="black" />
                  </mask>
                </defs>
                <rect
                  width="400"
                  height="300"
                  fill="var(--scrim-face)"
                  mask="url(#date2-face-oval-cutout)"
                />
                <ellipse
                  cx="200"
                  cy="148"
                  rx="86"
                  ry="112"
                  fill="none"
                  stroke={isLivenessComplete ? "var(--lime)" : "var(--white)"}
                  strokeWidth="3"
                  strokeDasharray={isLivenessComplete ? "none" : "8 6"}
                />
              </svg>

              {/* Environmental Status Badges */}
              <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold backdrop-blur-sm ${
                    lightingGood
                      ? "bg-[var(--lime)] text-[var(--ink)]"
                      : "bg-[var(--pink-soft)] text-[var(--pink)]"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-current" />
                  {lightingGood ? "Lighting OK" : "Improve lighting"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)]/80 px-3 py-1 text-[11px] font-bold text-[var(--white)] backdrop-blur-sm">
                  Keep face centered
                </span>
              </div>

              <div className="absolute inset-x-4 bottom-3.5 text-center">
                <span className="inline-block rounded-full bg-[var(--ink)]/85 px-4 py-1.5 text-xs font-bold text-[var(--white)] backdrop-blur-sm">
                  {livenessPhase === "aligning"
                    ? "Keep your whole face inside the oval"
                    : isLivenessComplete
                      ? "Ready — tap Capture & Verify"
                      : currentChallenge.instruction}
                </span>
              </div>
            </div>
          </div>

          {/* Right Panel: Real-Time Guidance & Challenge Sequence */}
          <div className="space-y-4 lg:col-span-5">
            <div className="space-y-4 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--blue)]">
                  {livenessPhase === "aligning"
                    ? "Guided Alignment"
                    : isLivenessComplete
                      ? "Challenges Complete"
                      : `Challenge ${challengeIndex + 1} of ${LIVENESS_CHALLENGES.length}`}
                </p>
                <h2 className="mt-1 text-base font-bold text-[var(--ink)]">
                  {livenessPhase === "aligning"
                    ? "Center your face"
                    : isLivenessComplete
                      ? "Ready to Capture Frame"
                      : currentChallenge.instruction}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  {livenessPhase === "aligning"
                    ? "Hold your device at eye level and look straight ahead."
                    : isLivenessComplete
                      ? "Hold steady and capture your live photo."
                      : currentChallenge.helper}
                </p>
              </div>

              <ol className="space-y-2">
                {LIVENESS_CHALLENGES.map((item, idx) => {
                  const done =
                    isLivenessComplete ||
                    (livenessPhase === "challenging" && idx < challengeIndex);
                  const active =
                    livenessPhase === "challenging" && idx === challengeIndex;

                  return (
                    <li
                      key={item.id}
                      className={`flex items-center gap-3 rounded-[10px] border px-3 py-2.5 text-xs transition-colors ${
                        active
                          ? "border-[var(--ink)] bg-[var(--white)] font-bold text-[var(--ink)]"
                          : done
                            ? "border-[var(--line)] bg-[var(--lime-soft)] font-bold text-[var(--ink)]"
                            : "border-[var(--line)] bg-[var(--white)] text-[var(--muted)]"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          active || done
                            ? "bg-[var(--lime)] text-[var(--ink)]"
                            : "bg-[var(--sage)] text-[var(--muted)]"
                        }`}
                      >
                        {done ? "✓" : idx + 1}
                      </span>
                      <span>{item.title}</span>
                    </li>
                  );
                })}
              </ol>

              <p className="flex items-start gap-2 rounded-[10px] border border-[var(--line)] bg-[var(--white)] p-3 text-[11px] leading-relaxed text-[var(--muted)]">
                <span className="font-bold text-[var(--ink)]">🔒</span>
                <span>
                  Strict privacy: frames are processed in volatile memory only —
                  never saved to gallery or browser storage.
                </span>
              </p>
            </div>

            <div className="space-y-2.5">
              {livenessPhase === "aligning" && (
                <SubmitButton type="button" onClick={handleStartLiveness}>
                  Start scan
                </SubmitButton>
              )}

              {livenessPhase === "challenging" && (
                <SubmitButton
                  type="button"
                  onClick={handleCompleteChallengeStep}
                >
                  {challengeIndex < LIVENESS_CHALLENGES.length - 1
                    ? "Completed — Next Prompt"
                    : "Complete Liveness Prompts"}
                </SubmitButton>
              )}

              {isLivenessComplete && (
                <SubmitButton type="button" onClick={() => void handleCapturePhoto()}>
                  Capture &amp; Verify Photo
                </SubmitButton>
              )}

              <SubmitButton
                type="button"
                variant="secondary"
                onClick={handleCancelCamera}
              >
                I&apos;m having trouble
              </SubmitButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (stage === "preview" && previewUrl) {
    return (
      <div className="space-y-5">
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

        <div className="mx-auto max-w-md space-y-4">
          <div className="overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--sage)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Captured face scan preview"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <p className="text-center text-xs text-[var(--muted)]">
            Confirm your face is clearly visible, centered, and well lit before
            submitting to date² verification.
          </p>

          <div className="flex flex-col gap-2.5">
            <SubmitButton
              type="button"
              isLoading={isSubmitting}
              loadingText="Checking scan..."
              onClick={() => void handleSubmitFaceScan()}
            >
              Submit Face Scan
            </SubmitButton>
            <SubmitButton
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => void handleRetake()}
            >
              Retake Photo
            </SubmitButton>
          </div>
        </div>
      </div>
    );
  }

  // Initial Intro Stage
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4">
          <h2 className="text-sm font-bold text-[var(--ink)]">
            Find even lighting
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Face a light source and avoid strong shadows.
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4">
          <h2 className="text-sm font-bold text-[var(--ink)]">
            Keep your face visible
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Remove sunglasses or anything covering your face.
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4">
          <h2 className="text-sm font-bold text-[var(--ink)]">
            Camera permission &amp; privacy
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Camera access starts only when you continue. Frames stay strictly in
            memory during verification.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <SubmitButton
          type="button"
          isLoading={webcam.status === "requesting"}
          loadingText="Requesting camera access..."
          onClick={() => void handleStartScan()}
        >
          Continue to camera
        </SubmitButton>
        <Link
          href="/security-check"
          className="v2-btn-secondary w-full"
        >
          Back to Security Check
        </Link>
      </div>
    </div>
  );
}
