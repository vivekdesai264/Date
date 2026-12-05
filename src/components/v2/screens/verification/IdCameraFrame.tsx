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
        "Camera is not supported in this browser. Use Upload PDF or photo below."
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
          ? "Camera access was blocked. Use Upload PDF or photo below."
          : "No camera available on this device. Use Upload PDF or photo below."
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
    <div className="space-y-[16px] py-[16px] [@media(max-height:520px)]:py-[8px]">
      <div
        style={{
          borderRadius: "var(--radius-card)",
          border: "1px solid var(--sky-border)",
          backgroundColor: "var(--id-frame-bg)",
        }}
        className="v2-id-frame relative mx-auto flex w-full max-w-[360px] items-center justify-center overflow-hidden p-[24px]"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 h-full w-full object-cover ${
            status === "ready" ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          aria-label={
            side === "front" ? "Live camera preview for front of ID" : "Live camera preview for back of ID"
          }
        />

        {status !== "ready" && (
          <div
            style={{
              borderRadius: "var(--radius-card)",
              backgroundColor: "var(--id-frame-inner)",
            }}
            className={`flex h-full w-full p-[24px] ${
              side === "front"
                ? "items-center gap-[16px]"
                : "flex-col justify-center space-y-[12px]"
            }`}
          >
            {side === "front" ? (
              <>
                <div
                  className="h-12 w-12 shrink-0 rounded-full"
                  style={{ backgroundColor: "var(--id-frame-skeleton)" }}
                />
                <div className="flex-1 space-y-[12px]">
                  <div
                    className="h-2.5 w-3/4 rounded-full"
                    style={{ backgroundColor: "var(--id-frame-skeleton)" }}
                  />
                  <div
                    className="h-2.5 w-full rounded-full"
                    style={{ backgroundColor: "var(--id-frame-skeleton)" }}
                  />
                  <div
                    className="h-2.5 w-2/3 rounded-full"
                    style={{ backgroundColor: "var(--id-frame-skeleton)" }}
                  />
                </div>
              </>
            ) : (
              <>
                <div
                  className="h-2.5 w-full rounded-full"
                  style={{ backgroundColor: "var(--id-frame-skeleton)" }}
                />
                <div
                  className="h-2.5 w-5/6 rounded-full"
                  style={{ backgroundColor: "var(--id-frame-skeleton)" }}
                />
                <div
                  className="h-2.5 w-2/3 rounded-full"
                  style={{ backgroundColor: "var(--id-frame-skeleton)" }}
                />
              </>
            )}
          </div>
        )}
      </div>

      <p
        className="text-center text-[0.875rem] font-semibold leading-[1.25rem]"
        style={{ color: "var(--white)" }}
      >
        {label}
      </p>

      {errorMessage && (
        <p
          role="status"
          className="mx-auto max-w-[360px] rounded-[8px] px-3 py-2 text-center text-[0.8125rem] leading-[1.25rem]"
          style={{
            backgroundColor: "var(--ink-border)",
            color: "var(--on-ink-muted)",
            border: "1px solid var(--slate)",
          }}
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
