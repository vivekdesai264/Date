"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus = "idle" | "requesting" | "ready" | "unavailable";

interface UseIdCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  errorMessage: string | null;
  requestCamera: () => Promise<boolean>;
  captureFrame: () => string | null;
}

export function useIdCamera(): UseIdCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

  const requestCamera = useCallback(async (): Promise<boolean> => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setStatus("unavailable");
      setErrorMessage(
        "Camera is not supported in this browser. Upload photos instead."
      );
      return false;
    }

    setStatus("requesting");
    setErrorMessage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setStatus("ready");
      return true;
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      setStatus("unavailable");
      setErrorMessage(
        name === "NotAllowedError" || name === "PermissionDeniedError"
          ? "Camera access was blocked. Upload photos instead."
          : "No camera available on this device. Upload photos instead."
      );
      return false;
    }
  }, []);

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 405;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopStream();
    return canvas.toDataURL("image/jpeg", 0.85);
  }, [stopStream]);

  return { videoRef, status, errorMessage, requestCamera, captureFrame };
}

interface IdCameraFrameProps {
  side: "front" | "back";
  label: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  errorMessage: string | null;
}

export function IdCameraFrame({
  side,
  label,
  videoRef,
  status,
  errorMessage,
}: IdCameraFrameProps) {
  return (
    <div className="space-y-3 py-2">
      <div className="rounded-[16px] bg-[var(--sage)] p-5">
        <div className="v2-id-frame relative mx-auto flex w-full max-w-[360px] items-center justify-center overflow-hidden rounded-[14px] border-2 border-dashed border-[var(--muted)]/50 bg-[var(--white)] p-4">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`absolute inset-0 h-full w-full object-cover ${
              status === "ready" ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
            aria-label={
              side === "front"
                ? "Live camera preview for front of ID"
                : "Live camera preview for back of ID"
            }
          />

          {status !== "ready" && (
            <div className="flex flex-col items-center justify-center gap-2 text-center">
              <span className="rounded-full bg-[var(--sage)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                {side === "front" ? "FRONT" : "BACK"}
              </span>
              <p className="text-xs font-medium text-[var(--muted)]">
                {side === "front" ? "Front of ID" : "Back of ID"}
              </p>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs font-semibold text-[var(--ink)]">
        {label}
      </p>

      {errorMessage && (
        <p
          role="status"
          className="mx-auto max-w-[360px] rounded-[10px] border border-[var(--pink)]/25 bg-[var(--pink-soft)] px-3 py-2 text-center text-xs font-semibold text-[var(--pink)]"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
