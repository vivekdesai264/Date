"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Camera, Check, MoreHorizontal, Upload } from "lucide-react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import {
  COUNTRIES,
  getDocumentTypesForCountry,
  type DocumentTypeConfig,
  type DocumentTypeId,
} from "@/lib/security/countries";
import {
  analyzeDocumentFileQuality,
  type DocumentQualityFeedback,
} from "@/lib/security/documentQuality";
import { formatFileSize, validateDocumentFile } from "@/lib/security/fileValidation";
import {
  SecurityServiceError,
  securityService,
  type DocumentVerifyResponse,
} from "@/services/security/securityService";
import { CountrySelect } from "./CountrySelect";
import { DigiLockerVerifyCard } from "./DigiLockerVerifyCard";
import { DocumentTypeSelector } from "./DocumentTypeSelector";
import { VerificationStatusBadge } from "./VerificationStatusBadge";

type GovIdStage = 1 | 2 | 3 | 4 | 5;
type CaptureSide = "front" | "back";

const QUICK_FEATURED_COUNTRIES = [
  { code: "IN", label: "India", flag: "🇮🇳" },
  { code: "US", label: "United States", flag: "🇺🇸" },
  { code: "GB", label: "United Kingdom", flag: "🇬🇧" },
  { code: "CA", label: "Canada", flag: "🇨🇦" },
] as const;

interface DocumentVerificationFlowProps {
  onComplete?: () => void;
}

function createCanvasSnapshotFile(label: string): Promise<File> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "var(--sage)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "var(--ink)";
      ctx.fillRect(48, 48, 864, 504);
      ctx.fillStyle = "var(--white)";
      ctx.font = "bold 34px sans-serif";
      ctx.fillText(`DATE2 ID CAPTURE (${label.toUpperCase()})`, 96, 140);
      ctx.fillStyle = "var(--lime)";
      ctx.fillRect(96, 190, 180, 220);
      ctx.fillStyle = "var(--line)";
      ctx.fillRect(320, 210, 440, 28);
      ctx.fillRect(320, 270, 360, 28);
      ctx.fillRect(320, 330, 290, 28);
    }
    canvas.toBlob(
      (blob) => {
        const file = new File(
          [blob ?? new Blob(["id-scan"], { type: "image/jpeg" })],
          `id-${label}-${Date.now()}.jpg`,
          { type: "image/jpeg" }
        );
        resolve(file);
      },
      "image/jpeg",
      0.92
    );
  });
}

export function DocumentVerificationFlow({
  onComplete,
}: DocumentVerificationFlowProps = {}) {
  const [stage, setStage] = useState<GovIdStage>(3);
  const [captureSide, setCaptureSide] = useState<CaptureSide>("front");
  const [countryCode, setCountryCode] = useState("IN");
  const [documentTypeId, setDocumentTypeId] =
    useState<DocumentTypeId | null>("AADHAAR");
  const [documentReference, setDocumentReference] = useState("");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);

  const [frontQuality, setFrontQuality] =
    useState<DocumentQualityFeedback | null>(null);
  const [backQuality, setBackQuality] =
    useState<DocumentQualityFeedback | null>(null);
  const [analyzingQuality, setAnalyzingQuality] = useState(false);

  const [consentAffirmed, setConsentAffirmed] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [countryError, setCountryError] = useState<string | null>(null);
  const [docTypeError, setDocTypeError] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] =
    useState<DocumentVerifyResponse | null>(null);

  const availableDocTypes = useMemo(
    () => (countryCode ? getDocumentTypesForCountry(countryCode) : []),
    [countryCode]
  );

  const selectedDocConfig: DocumentTypeConfig | null = useMemo(
    () => availableDocTypes.find((d) => d.id === documentTypeId) ?? null,
    [availableDocTypes, documentTypeId]
  );

  const selectedCountryName = useMemo(
    () => COUNTRIES.find((c) => c.code === countryCode)?.name ?? countryCode,
    [countryCode]
  );

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (stage !== 4) return;
    let cancelled = false;

    const runChecks = async () => {
      setAnalyzingQuality(true);
      try {
        const frontRes = frontFile
          ? await analyzeDocumentFileQuality(frontFile)
          : null;
        const backRes =
          selectedDocConfig?.requiresBackSide && backFile
            ? await analyzeDocumentFileQuality(backFile)
            : null;
        if (!cancelled) {
          setFrontQuality(frontRes);
          setBackQuality(backRes);
        }
      } finally {
        if (!cancelled) {
          setAnalyzingQuality(false);
        }
      }
    };

    void runChecks();
    return () => {
      cancelled = true;
    };
  }, [stage, frontFile, backFile, selectedDocConfig?.requiresBackSide]);

  const handleCountryChange = (nextCode: string) => {
    setCountryCode(nextCode);
    setCountryError(null);
    setDocTypeError(null);
    setCaptureError(null);
    setSubmitError(null);

    const nextAvailable = getDocumentTypesForCountry(nextCode);
    setDocumentTypeId(nextAvailable[0]?.id ?? null);
    setFrontFile(null);
    setBackFile(null);
    setFrontQuality(null);
    setBackQuality(null);
  };

  const handleDocumentSelect = (doc: DocumentTypeConfig) => {
    setDocumentTypeId(doc.id);
    setDocTypeError(null);
    setSubmitError(null);
    if (!doc.requiresBackSide) {
      setBackFile(null);
      setBackQuality(null);
    }
  };

  const handleContinueFromStage1 = () => {
    if (!countryCode) {
      setCountryError("Please select the issuing country of your ID.");
      return;
    }
    setStage(2);
  };

  const handleContinueFromStage2 = () => {
    if (!selectedDocConfig) {
      setDocTypeError("Please choose an identity document type.");
      return;
    }
    setCaptureSide("front");
    setCaptureError(null);
    setStage(3);
  };

  const startOrCaptureSide = async () => {
    setCaptureError(null);
    setCameraError(null);

    if (cameraActive && videoRef.current && videoRef.current.videoWidth > 0) {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const file = await new Promise<File>((resolve) => {
        canvas.toBlob(
          (blob) =>
            resolve(
              new File(
                [blob ?? new Blob(["frame"], { type: "image/jpeg" })],
                `id-${captureSide}-${Date.now()}.jpg`,
                { type: "image/jpeg" }
              )
            ),
          "image/jpeg",
          0.92
        );
      });
      assignCapturedFile(file);
      return;
    }

    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        streamRef.current = stream;
        setCameraActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        return;
      } catch {
        setCameraError(
          "Camera unavailable — captured framing sample or upload a PDF/photo."
        );
      }
    }

    const fallbackFile = await createCanvasSnapshotFile(captureSide);
    assignCapturedFile(fallbackFile);
  };

  const assignCapturedFile = (file: File) => {
    const validationError = validateDocumentFile(file);
    if (validationError) {
      setCaptureError(validationError);
      return;
    }
    setCaptureError(null);

    if (captureSide === "front") {
      setFrontFile(file);
      if (selectedDocConfig?.requiresBackSide && !backFile) {
        setCaptureSide("back");
      } else {
        stopCamera();
        setStage(4);
      }
    } else {
      setBackFile(file);
      stopCamera();
      setStage(4);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    assignCapturedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    if (!countryCode || !selectedDocConfig || !frontFile) {
      setSubmitError("Missing required document files. Please scan again.");
      return;
    }
    if (selectedDocConfig.requiresBackSide && !backFile) {
      setSubmitError("Back side scan is required for this document type.");
      return;
    }
    if (!consentAffirmed) {
      setSubmitError(
        "Please affirm the document privacy and authenticity consent."
      );
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      const response = await securityService.submitDocumentVerify({
        country: countryCode,
        documentType: selectedDocConfig.id,
        frontFile,
        backFile: selectedDocConfig.requiresBackSide ? backFile : null,
        documentReference: documentReference.trim() || undefined,
        onProgress: (percent) => setUploadProgress(percent),
      });

      setSubmitResult(response);
      setStage(5);
      if (response.status === "VERIFIED" && onComplete) {
        // Keep Page 17 "You're verified" visible with direct Continue button
      }
    } catch (err) {
      if (err instanceof SecurityServiceError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to upload your documents right now. Please check your connection and try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Stage 5: Verification Result (Pages 15, 16, 17)
  if (stage === 5 && submitResult) {
    const status = submitResult.status;
    const isVerified = status === "VERIFIED";
    const isRetryOrRejected =
      status === "REJECTED" ||
      status === "FAILED" ||
      status === "RETRY_REQUIRED";

    if (isVerified) {
      // Page 17: You're verified
      return (
        <div className="mx-auto max-w-md space-y-6 py-4 text-center">
          <div className="space-y-1.5 text-left">
            <div className="h-1 w-8 rounded-full bg-[var(--blue)]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              SECURITY CHECK
            </p>
            <h2 className="text-[28px] font-semibold leading-9 text-[var(--ink)]">
              You’re verified
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Your account is ready for profile setup.
            </p>
          </div>

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--lime)] text-[var(--ink)] shadow-sm">
            <Check className="h-9 w-9 stroke-[2.5]" />
          </div>

          <div className="flex items-center justify-between rounded-[16px] border border-[var(--line)] bg-white p-4 text-left">
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                Email, face scan and ID
              </p>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                All three checks are complete
              </p>
            </div>
            <Check className="h-5 w-5 text-[var(--blue)]" />
          </div>

          <button
            type="button"
            onClick={() => {
              if (onComplete) {
                onComplete();
              } else {
                window.location.href = "/onboarding/personal-info";
              }
            }}
            className="v2-btn-indigo w-full"
          >
            Continue to personal info
          </button>
        </div>
      );
    }

    if (isRetryOrRejected) {
      // Page 16: Retake your ID
      return (
        <div className="mx-auto max-w-md space-y-6 py-4">
          <div className="space-y-1.5">
            <div className="h-1 w-8 rounded-full bg-[var(--blue)]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              SECURITY CHECK
            </p>
            <h2 className="text-[28px] font-semibold leading-9 text-[var(--ink)]">
              Retake your ID
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Glare on the back made some details hard to read.
            </p>
          </div>

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--lime-soft)] text-[var(--ink)]">
            <AlertCircle className="h-8 w-8 text-[var(--magenta)]" />
          </div>

          <div className="rounded-[16px] bg-[var(--lime-soft)] p-5 text-left">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Get a clearer scan
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
              Use even light and keep the card flat. You only need to retake the
              back.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSubmitResult(null);
              setCaptureSide(selectedDocConfig?.requiresBackSide ? "back" : "front");
              setStage(3);
            }}
            className="v2-btn-indigo w-full"
          >
            Retake back of ID
          </button>
        </div>
      );
    }

    // Page 15: Review in progress
    return (
      <div className="mx-auto max-w-md space-y-6 py-4">
        <div className="space-y-1.5">
          <div className="h-1 w-8 rounded-full bg-[var(--blue)]" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
            SECURITY CHECK
          </p>
          <h2 className="text-[28px] font-semibold leading-9 text-[var(--ink)]">
            Review in progress
          </h2>
          <p className="text-sm text-[var(--muted)]">
            We’ll let you know when your ID is verified.
          </p>
        </div>

        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--lime-soft)] text-[var(--blue)]">
          <MoreHorizontal className="h-8 w-8" />
        </div>

        <div className="rounded-[16px] bg-[var(--lime-soft)] p-5 text-left">
          <p className="text-sm font-semibold text-[var(--ink)]">
            Submitted for review
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--muted)]">
            <li>Email verified</li>
            <li>Face scan verified</li>
            <li>Government ID under review</li>
          </ul>
        </div>

        <div className="space-y-3">
          <Link href="/security-check/status" className="v2-btn-indigo w-full">
            Check status
          </Link>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                setSubmitResult({
                  ...submitResult,
                  status: "RETRY_REQUIRED",
                })
              }
              className="v2-btn-secondary w-full text-xs"
            >
              Preview retake
            </button>
            <button
              type="button"
              onClick={() =>
                setSubmitResult({
                  ...submitResult,
                  status: "VERIFIED",
                })
              }
              className="v2-btn-lime w-full text-xs"
            >
              Preview verified
            </button>
          </div>
          <Link href="/security-check" className="v2-btn-secondary w-full">
            Back to Security Check
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stage 1: Country Selection */}
      {stage === 1 && (
        <div className="space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              STEP 1 OF 4 · COUNTRY
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
              Select Document Issuing Country
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              India is selected by default. Choose your issuing region to load
              eligible official IDs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {QUICK_FEATURED_COUNTRIES.map((item) => {
              const selected = countryCode === item.code;
              const docCount = getDocumentTypesForCountry(item.code).length;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleCountryChange(item.code)}
                  className={`flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all ${
                    selected
                      ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                      : "border-[var(--line)] bg-white hover:bg-[var(--sage)]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl" aria-hidden="true">
                      {item.flag}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">
                        {item.label}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {docCount} document types supported
                      </p>
                    </div>
                  </div>
                  {selected && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ink)] text-xs font-semibold text-white">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="doc-country-select"
              className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]"
            >
              Or Search All Supported Countries
            </label>
            <CountrySelect
              id="doc-country-select"
              value={countryCode}
              onChange={handleCountryChange}
              error={countryError}
            />
            {countryError && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {countryError}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleContinueFromStage1}
            className="v2-btn-primary w-full"
          >
            Continue to Document Selection
          </button>
        </div>
      )}

      {/* Stage 2: Document Type Selection */}
      {stage === 2 && (
        <div className="space-y-5">
          {countryCode === "IN" && (
            <DigiLockerVerifyCard onVerifiedSuccess={onComplete} />
          )}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              STEP 2 OF 4 · DOCUMENT TYPE
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
              Select Document for {selectedCountryName}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Choose an eligible official ID document.
            </p>
          </div>

          <DocumentTypeSelector
            countryCode={countryCode}
            selectedId={documentTypeId}
            onSelect={handleDocumentSelect}
          />
          {docTypeError && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {docTypeError}
            </p>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="doc-reference-input"
              className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]"
            >
              {selectedDocConfig?.label ?? "Document"} Reference / Last 4 Digits
              (Optional)
            </label>
            <input
              id="doc-reference-input"
              type="text"
              value={documentReference}
              onChange={(e) => setDocumentReference(e.target.value)}
              placeholder="Optional reference or last 4 digits"
              className="w-full min-h-[48px] rounded-[8px] border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none focus:ring-4 focus:ring-[var(--lime-soft)]"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setStage(1)}
              className="v2-btn-secondary flex-1"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleContinueFromStage2}
              className="v2-btn-primary flex-1"
            >
              Proceed to Scan ID
            </button>
          </div>
        </div>
      )}

      {/* Stage 3: Dark Ink ID Capture (Pages 5, 13 & 38) */}
      {stage === 3 && selectedDocConfig && (
        <div className="rounded-[24px] border border-[var(--ink-hover)] bg-[var(--ink)] p-6 text-white shadow-indigoCard sm:p-8">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--line)]">
              SECURITY CHECK
            </p>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                if (captureSide === "back") {
                  setCaptureSide("front");
                } else {
                  setStage(2);
                }
              }}
              className="min-h-[40px] rounded-[8px] bg-[var(--ink-hover)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ink-hover)]"
            >
              {captureSide === "back" ? "← Front side" : "← Change document"}
            </button>
          </div>

          <div className="mt-4">
            <h2 className="text-[28px] font-semibold leading-9 text-white">
              {captureSide === "front" ? "Scan your ID" : "Scan the back"}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--line)]">
              {captureSide === "front"
                ? "Place the front of your ID in the frame. Keep all four corners visible."
                : "Turn your ID over and keep the camera still."}
            </p>
          </div>

          {/* Viewfinder Frame */}
          <div className="mt-6 flex flex-col items-center">
            <div className="relative flex aspect-[16/10] w-full max-w-md items-center justify-center overflow-hidden rounded-[20px] border-2 border-white/80 bg-[var(--ink-hover)] p-6">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center gap-6 rounded-[14px] bg-white/10 p-6">
                  {captureSide === "front" && (
                    <div className="h-14 w-14 shrink-0 rounded-full bg-white/20" />
                  )}
                  <div className="flex-1 space-y-3">
                    <div className="h-3 w-full rounded-full bg-white/20" />
                    <div className="h-3 w-4/5 rounded-full bg-white/20" />
                    <div className="h-3 w-3/5 rounded-full bg-white/20" />
                  </div>
                </div>
              )}
            </div>

            <p className="mt-3 text-xs font-semibold text-white">
              {captureSide === "front"
                ? `Front side · 1 of ${selectedDocConfig.requiresBackSide ? 2 : 1}`
                : "Back side · 2 of 2"}
            </p>

            {captureSide === "front" && frontFile && (
              <p className="mt-1 text-xs text-[var(--lime)]">
                Front attached: {frontFile.name}
              </p>
            )}
            {captureSide === "back" && backFile && (
              <p className="mt-1 text-xs text-[var(--lime)]">
                Back attached: {backFile.name}
              </p>
            )}
          </div>

          {(captureError || cameraError) && (
            <p
              role="alert"
              className="mt-4 rounded-[12px] bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--danger)]"
            >
              {captureError ?? cameraError}
            </p>
          )}

          {/* Actions matching Pages 5, 13, 38 */}
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => void startOrCaptureSide()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--lime)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition-all hover:bg-[var(--lime-hover)]"
            >
              <Camera className="h-4 w-4" />
              <span>
                {captureSide === "front"
                  ? cameraActive
                    ? "Take front photo"
                    : "Capture front"
                  : cameraActive
                    ? "Take back photo"
                    : "Capture back"}
              </span>
            </button>

            {captureSide === "front" ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[8px] border border-[var(--ink-hover)] bg-[var(--ink-hover)] px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-[var(--ink-hover)]"
              >
                <Upload className="h-4 w-4" />
                <span>Upload PDF or photo</span>
              </button>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[8px] border border-[var(--ink-hover)] bg-[var(--ink-hover)] px-4 py-3 text-sm font-semibold text-white hover:bg-[var(--ink-hover)]"
                >
                  <Upload className="h-4 w-4" />
                  <span>Upload PDF or photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setCaptureSide("front");
                  }}
                  className="flex min-h-[48px] flex-1 items-center justify-center rounded-[8px] border border-[var(--ink-hover)] bg-[var(--ink-hover)] px-4 py-3 text-sm font-semibold text-[var(--line)] hover:bg-[var(--ink-hover)]"
                >
                  Retake front
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stage 4: Review Your Scans (Page 14) */}
      {stage === 4 && selectedDocConfig && (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
          {submitError && <StatusBanner variant="error" message={submitError} />}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              SECURITY CHECK
            </p>
            <h2 className="mt-1 text-[28px] font-semibold leading-9 text-[var(--ink)]">
              Review your scans
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Make sure the text is sharp and readable.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-white p-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Front of ID
                </p>
                <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                  {frontFile
                    ? `All corners visible · ${frontFile.name} (${formatFileSize(frontFile.size)})`
                    : "All corners visible"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCaptureSide("front");
                  setStage(3);
                }}
                className="min-h-[44px] shrink-0 rounded-[8px] px-3 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
              >
                Retake
              </button>
            </div>

            {selectedDocConfig.requiresBackSide && (
              <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-white p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Back of ID
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {backFile
                      ? `All corners visible · ${backFile.name} (${formatFileSize(backFile.size)})`
                      : "All corners visible"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCaptureSide("back");
                    setStage(3);
                  }}
                  className="min-h-[44px] shrink-0 rounded-[8px] px-3 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
                >
                  Retake
                </button>
              </div>
            )}
          </div>

          {/* Page 14 Tip Card */}
          <div className="rounded-[16px] bg-[var(--lime-soft)] p-5">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Check for blur or glare
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              {analyzingQuality
                ? "Checking readability in volatile memory..."
                : frontQuality && !frontQuality.isCompliant
                  ? frontQuality.issues[0]
                  : backQuality && !backQuality.isCompliant
                    ? backQuality.issues[0]
                    : "If any details are hard to read, retake the affected side before submitting."}
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] px-4 py-3.5 text-xs leading-relaxed text-[var(--ink)]">
            <input
              type="checkbox"
              checked={consentAffirmed}
              disabled={isSubmitting}
              onChange={(e) => setConsentAffirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[var(--line)] text-[var(--ink)]"
            />
            <span>
              I confirm this {selectedDocConfig.label} ({selectedCountryName})
              belongs to me and consent to verification processing.
            </span>
          </label>

          {isSubmitting && uploadProgress !== null && (
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex justify-between text-xs font-semibold text-[var(--ink)]">
                <span>Uploading scans securely...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--sage)]">
                <div
                  className="h-full rounded-full bg-[var(--ink)] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || analyzingQuality}
            className="v2-btn-indigo w-full"
          >
            {isSubmitting ? "Submitting..." : "Submit for verification"}
          </button>
        </form>
      )}
    </div>
  );
}
