"use client";

import React, { useEffect, useRef, useState } from "react";
import { useWebcam } from "@/hooks/useWebcam";
import {
  formatFileSize,
  isPdfFile,
  validateDocumentFile,
} from "@/lib/security/fileValidation";

interface DocumentDropzoneProps {
  id: string;
  label: string;
  helperText: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  disabled?: boolean;
  error?: string | null;
  onError?: (error: string | null) => void;
}

export function DocumentDropzone({
  id,
  label,
  helperText,
  file,
  onFileChange,
  disabled = false,
  error,
  onError,
}: DocumentDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [snapshotBlob, setSnapshotBlob] = useState<Blob | null>(null);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const webcam = useWebcam();

  useEffect(() => {
    if (!file || isPdfFile(file)) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    if (!snapshotBlob) {
      setSnapshotUrl(null);
      return;
    }
    const url = URL.createObjectURL(snapshotBlob);
    setSnapshotUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [snapshotBlob]);

  const acceptFile = (candidate: File | null) => {
    if (!candidate) return;
    const validationError = validateDocumentFile(candidate);
    if (validationError) {
      onError?.(validationError);
      return;
    }
    onError?.(null);
    onFileChange(candidate);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0] ?? null;
    acceptFile(dropped);
  };

  const openWebcamSnapshot = async () => {
    setSnapshotBlob(null);
    setCameraOpen(true);
    await webcam.startCamera("environment");
  };

  const closeWebcamSnapshot = () => {
    webcam.stopCamera();
    setSnapshotBlob(null);
    setCameraOpen(false);
  };

  const handleCaptureSnapshot = async () => {
    const blob = await webcam.capturePhoto({ mirror: false, quality: 0.92 });
    if (!blob) return;
    webcam.stopCamera();
    setSnapshotBlob(blob);
  };

  const confirmSnapshot = () => {
    if (!snapshotBlob) return;
    const snapshotFile = new File(
      [snapshotBlob],
      `${id}-webcam-snapshot.jpg`,
      { type: "image/jpeg" }
    );
    acceptFile(snapshotFile);
    setSnapshotBlob(null);
    setCameraOpen(false);
  };

  return (
    <div className="space-y-2.5 font-helvetica">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-bold text-[var(--ink)]">
          {label}
        </label>
        {!file && !cameraOpen && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => void openWebcamSnapshot()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--sage)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] disabled:opacity-50"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-3.5 w-3.5"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            Use Camera
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          acceptFile(picked);
          e.currentTarget.value = "";
        }}
      />

      {cameraOpen ? (
        <div className="space-y-3 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[var(--ink)]">
              Document Camera Capture
            </p>
            <button
              type="button"
              onClick={closeWebcamSnapshot}
              className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Cancel
            </button>
          </div>

          {snapshotUrl ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--white)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={snapshotUrl}
                  alt={`${label} snapshot preview`}
                  className="max-h-60 w-full bg-[var(--sage)] object-contain"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void openWebcamSnapshot()}
                  className="flex-1 min-h-[44px] rounded-[10px] border border-[var(--line)] bg-[var(--white)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                >
                  Retake Camera
                </button>
                <button
                  type="button"
                  onClick={confirmSnapshot}
                  className="flex-1 min-h-[44px] rounded-[10px] bg-[var(--lime)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                >
                  Use This Photo
                </button>
              </div>
            </div>
          ) : webcam.status === "active" ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--ink)]">
                <video
                  ref={webcam.videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="max-h-60 w-full object-cover"
                />
                {/* Rectangular corner framing guide */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 rounded-[12px] border-2 border-dashed border-[var(--lime)]/85"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleCaptureSnapshot()}
                className="min-h-[44px] w-full rounded-[10px] bg-[var(--lime)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
              >
                Capture Document Snapshot
              </button>
            </div>
          ) : (
            <div className="space-y-2 rounded-[12px] border border-[var(--line)] bg-[var(--white)] p-4 text-center text-xs text-[var(--muted)]">
              <p>
                {webcam.errorMessage ??
                  (webcam.status === "requesting"
                    ? "Requesting camera permission..."
                    : "Preparing camera...")}
              </p>
              {(webcam.status === "permission-denied" ||
                webcam.status === "unavailable" ||
                webcam.status === "error") && (
                <button
                  type="button"
                  onClick={() => void webcam.startCamera("environment")}
                  className="rounded-[10px] bg-[var(--lime)] px-3 py-1.5 font-semibold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                >
                  Retry Camera
                </button>
              )}
            </div>
          )}
        </div>
      ) : file ? (
        <div className="rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {previewUrl ? (
              <div className="h-28 w-full shrink-0 overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--white)] sm:w-40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt={`${label} preview`}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-28 w-full shrink-0 flex-col items-center justify-center rounded-[12px] border border-[var(--line)] bg-[var(--white)] text-[var(--ink)] sm:w-40">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-8 w-8 text-[var(--ink)]"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                <span className="mt-1 text-[11px] font-bold">PDF File</span>
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="truncate text-sm font-bold text-[var(--ink)]">
                  {file.name}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {formatFileSize(file.size)} · Ready in volatile memory ✓
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => inputRef.current?.click()}
                  className="rounded-[10px] border border-[var(--line)] bg-[var(--white)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] disabled:opacity-50"
                >
                  Replace File
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onError?.(null);
                    onFileChange(null);
                  }}
                  className="rounded-[10px] border border-[var(--pink)]/30 bg-[var(--pink-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--pink)] transition-colors hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pink)] disabled:opacity-50"
                >
                  Remove File
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-5 py-7 text-center transition-colors ${
            error
              ? "border-[var(--pink)] bg-[var(--pink-soft)]/50"
              : isDragging
                ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                : "border-[var(--line)] bg-[var(--sage)] hover:border-[var(--ink)]/50"
          }`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-[var(--line)] bg-[var(--white)] text-[var(--ink)]">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </span>

          <p className="mt-3 text-sm font-bold text-[var(--ink)]">
            Drag and drop your file here
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">{helperText}</p>

          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="mt-4 min-h-[40px] rounded-[10px] border border-[var(--line)] bg-[var(--white)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] disabled:opacity-50"
          >
            Browse Files
          </button>

          <p className="mt-2.5 text-[11px] text-[var(--muted)]">
            JPG, PNG, WebP or PDF · Max 10 MB
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-[10px] border border-[var(--pink)]/25 bg-[var(--pink-soft)] px-3 py-2 text-xs font-semibold text-[var(--pink)]">
          {error}
        </p>
      )}
    </div>
  );
}
